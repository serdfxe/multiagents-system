import json

from app.config import get_settings
from app.llm.client import LLMResult
from app.services.evaluation import Evaluator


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
