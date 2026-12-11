"""Run repeatable comparisons from a saved demo dataset.

Example:
  PYTHONPATH=backend python backend/scripts/compare_dataset.py \
    backend/app/seed/demo_product_edge.json --provider real --repeats 3 \
    --output docs/experiment-runs/product-edge.json

The output includes complete scorecards and agent trace. Never commit outputs
from interviews containing private candidate data.
"""

import argparse
import asyncio
import hashlib
import json
import time
from datetime import datetime, timezone
from pathlib import Path

from app.agents.orchestrator import Orchestrator
from app.config import get_settings
from app.llm.mock import MockLLMClient
from app.schemas.rubric import Competency
from app.services.evaluation import Evaluator
from app.services.transcript import parse_transcript


async def run(dataset: Path, provider: str, repeats: int, output: Path) -> None:
    raw = dataset.read_bytes()
    data = json.loads(raw)
    settings = get_settings()
    if provider == "real" and settings.is_mock:
        raise ValueError("Real provider is not configured in the environment")
    if provider == "mock":
        client = MockLLMClient()
    else:
        from app.llm.factory import build_llm_client

        client = build_llm_client(settings)
    competencies = [Competency(**item) for item in data["competencies"]]
    episodes = parse_transcript(data["transcript"])
    if not episodes or any(ep.speaker == "unknown" for ep in episodes):
        raise ValueError("Interview must have parsed episodes with known speaker roles")

    result = {
        "dataset": str(dataset),
        "dataset_sha256": hashlib.sha256(raw).hexdigest(),
        "provider": provider if provider == "mock" else settings.llm_provider,
        "model": "mock" if provider == "mock" else settings.llm_model,
        "temperature": settings.llm_temperature,
        "review_iterations_limit": settings.max_review_iterations,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "runs": [],
    }
    output.parent.mkdir(parents=True, exist_ok=True)
    for index in range(repeats):
        start = time.monotonic()
        scorecard, trace = await Orchestrator(client, settings).run(
            data["role"], data["level"], competencies, episodes, data.get("resume", "")
        )
        multi_seconds = round(time.monotonic() - start, 2)
        start = time.monotonic()
        comparison = await Evaluator(client, settings).run(
            data["role"], data["level"], competencies, episodes,
            scorecard, data.get("resume", ""),
        )
        result["runs"].append({
            "index": index + 1,
            "multi_agent_seconds": multi_seconds,
            "baseline_seconds": round(time.monotonic() - start, 2),
            "comparison": comparison.model_dump(),
            "trace": trace,
        })
        output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n")
        print(f"Saved run {index + 1}/{repeats} to {output}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dataset", type=Path)
    parser.add_argument("--provider", choices=["mock", "real"], default="mock")
    parser.add_argument("--repeats", type=int, default=1)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    if args.repeats < 1:
        parser.error("--repeats must be at least 1")
    asyncio.run(run(args.dataset, args.provider, args.repeats, args.output))


if __name__ == "__main__":
    main()
