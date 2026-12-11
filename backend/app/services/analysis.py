import asyncio

from app.agents.orchestrator import Orchestrator
from app.config import Settings
from app.db.base import SessionFactory
from app.llm.factory import build_llm_client
from app.repositories import interviews as interviews_repo
from app.repositories import rubrics as rubrics_repo
from app.repositories import sessions as sessions_repo
from app.schemas.interview import Episode
from app.schemas.rubric import Competency


async def run_analysis(session_id: int, settings: Settings) -> None:
    # A background job must use its own DB session: the request's session has closed.
    async with SessionFactory() as db:
        record = await sessions_repo.get(db, session_id)
        if record is None or record.status != "pending":
            return
        try:
            rubric = await rubrics_repo.get(db, record.rubric_id)
            interview = await interviews_repo.get(db, record.interview_id)
            if rubric is None or interview is None:
                raise ValueError("Missing analysis input")
            competencies = [Competency(**c) for c in rubric.competencies]
            episodes = [Episode(**e) for e in interview.episodes]
            scorecard, trace = await Orchestrator(build_llm_client(settings), settings).run(
                rubric.role, rubric.level, competencies, episodes, record.resume
            )
            await sessions_repo.save_result(
                db, record, scorecard.model_dump(), trace, status="ready"
            )
        except asyncio.CancelledError:
            raise  # A pending job is retried on the next startup.
        except Exception:
            await db.rollback()
            await sessions_repo.mark_failed(db, record)
