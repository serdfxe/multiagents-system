import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import (
    auth,
    demo,
    evaluation,
    export,
    extract,
    health,
    interviews,
    rubrics,
    sessions,
    transcribe,
)
from app.config import get_settings
from app.db.base import SessionFactory, create_all
from app.repositories import sessions as sessions_repo
from app.services.analysis import run_analysis


@asynccontextmanager
async def lifespan(app: FastAPI):
    await create_all()
    async with SessionFactory() as db:
        pending_ids = await sessions_repo.list_pending_ids(db)
    # Resume jobs interrupted by a deployment or process restart.
    semaphore = asyncio.Semaphore(2)

    async def resume(session_id: int) -> None:
        async with semaphore:
            await run_analysis(session_id, get_settings())

    recovery_tasks = [asyncio.create_task(resume(id)) for id in pending_ids]
    try:
        yield
    finally:
        for task in recovery_tasks:
            task.cancel()
        await asyncio.gather(*recovery_tasks, return_exceptions=True)


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(title=settings.app_name, version="0.1.0", lifespan=lifespan)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    for module in (
        health,
        auth,
        rubrics,
        interviews,
        transcribe,
        extract,
        sessions,
        evaluation,
        export,
        demo,
    ):
        app.include_router(module.router, prefix="/api")

    return app


app = create_app()
