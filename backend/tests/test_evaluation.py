import json

from app.config import get_settings
from app.llm.client import LLMResult
from app.schemas.rubric import Competency
from app.schemas.scorecard import Scorecard, ScorecardRow
from app.services.evaluation import Evaluator, compute_metrics


class BaselineWithFreeFormQuestions:
    async def chat(self, messages, tools=None, response_format=None):
        return LLMResult(
            content=json.dumps(
                {
                    "rows": [
                        {
                            "competency_id": "problem_framing",
                            "name": "Постановка проблемы",
                            "conclusion": "Ответила по существу",
                            "sufficiency": "confirmed",
                        }
                    ],
                    "next_questions": ["Как проверяли проблему?"],
                },
                ensure_ascii=False,
            )
        )


async def test_baseline_ignores_free_form_questions():
    evaluator = Evaluator(BaselineWithFreeFormQuestions(), get_settings())
    scorecard = await evaluator.baseline_scorecard(
        "Product Manager", "middle", [], []
    )
    assert scorecard.role == "Product Manager"
    assert scorecard.rows[0].sufficiency == "confirmed"
    assert scorecard.next_questions == []


def test_metrics_count_competencies_once(monkeypatch):
    from app.services import heuristics

    competency = Competency(id="a", name="A", description="", good_signals=[], keywords=[])
    monkeypatch.setattr(heuristics, "no_data_competency_ids", lambda *_: {"a"})
    monkeypatch.setattr(heuristics, "hinted_competency_ids", lambda *_: {"a"})
    monkeypatch.setattr(heuristics, "told_only_competency_ids", lambda *_: set())
    monkeypatch.setattr(
        heuristics, "match_competency", lambda *_: type("Match", (), {"candidate_ids": []})()
    )
    scorecard = Scorecard(
        rows=[
            ScorecardRow(
                competency_id="a",
                name="A",
                sufficiency="confirmed",
                provenance="independent",
                disputed=True,
            )
        ]
    )
    metrics = compute_metrics("multi_agent", scorecard, [], [competency])
    assert metrics.rows == 1
    assert metrics.unsupported_conclusions == 1
    assert metrics.flagged_disputes == 1
