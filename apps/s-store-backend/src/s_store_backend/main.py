from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, PlainTextResponse
from redis.asyncio import Redis
from redis.asyncio.retry import Retry
from redis.backoff import NoBackoff
from shared.domain.errors import CommonErrorCode
from shared.infrastructure.persistence.database import create_engine, create_session_factory
from shared.presentation.http.errors import error_content, register_error_handlers
from starlette.middleware.base import RequestResponseEndpoint

from s_store_backend.catalog.infrastructure.cache import CatalogCache
from s_store_backend.catalog.presentation.http.router import router as catalog_router
from s_store_backend.config.settings import Settings, get_settings
from s_store_backend.identity.presentation.http.router import router as identity_router
from s_store_backend.presentation.http.errors import DEFAULT_ERROR_RESPONSES
from s_store_backend.presentation.http.rate_limit import RateLimiter


def create_app(settings: Settings | None = None) -> FastAPI:
    resolved_settings = settings or get_settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        engine = create_engine(
            resolved_settings.async_database_url,
            echo=resolved_settings.database_echo,
            pooled=resolved_settings.database_pooled,
        )
        app.state.session_factory = create_session_factory(engine)
        redis = None
        if resolved_settings.redis_url:
            redis = Redis.from_url(
                resolved_settings.redis_url.get_secret_value(),
                socket_connect_timeout=0.25,
                socket_timeout=0.25,
                retry=Retry(NoBackoff(), 0),
            )
        app.state.rate_limiter = RateLimiter(redis, resolved_settings)
        app.state.catalog_cache = CatalogCache(
            redis, resolved_settings.redis_namespace, resolved_settings.catalog_cache_ttl_seconds
        )
        try:
            yield
        finally:
            await engine.dispose()
            if redis is not None:
                await redis.aclose()

    app = FastAPI(title="s-store API", lifespan=lifespan, responses=DEFAULT_ERROR_RESPONSES)
    app.state.settings = resolved_settings

    @app.middleware("http")
    async def limit_requests(request: Request, call_next: RequestResponseEndpoint) -> Response:
        retry_after = await request.app.state.rate_limiter.retry_after(request)
        if retry_after is not None:
            return JSONResponse(
                status_code=429,
                headers={"Retry-After": str(retry_after), "Cache-Control": "no-store"},
                content=error_content("Too many requests", CommonErrorCode.RATE_LIMITED, {"retry_after": retry_after}),
            )
        return await call_next(request)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=resolved_settings.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
        expose_headers=["Retry-After"],
        allow_headers=["*"],
    )
    register_error_handlers(app)
    app.include_router(identity_router)
    app.include_router(catalog_router)

    @app.get("/", response_class=PlainTextResponse)
    def hello() -> str:
        return "Hello world"

    return app


def main() -> None:
    uvicorn.run("s_store_backend.main:create_app", factory=True, host="127.0.0.1", port=8000)


if __name__ == "__main__":
    main()
