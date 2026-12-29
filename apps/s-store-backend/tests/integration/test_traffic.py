import asyncio
import os
from uuid import uuid4

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import SecretStr
from redis import Redis

from s_store_backend.catalog.application.use_cases.sneaker import ListSneakers
from s_store_backend.config.settings import Settings
from s_store_backend.identity.domain.value_objects.role import Role
from s_store_backend.main import create_app
from s_store_backend.presentation.http import rate_limit
from support.identity import ADMIN_EMAIL, login, seed_user


def test_local_limits_are_independent_and_expire(app: FastAPI, monkeypatch: pytest.MonkeyPatch) -> None:
    settings = app.state.settings
    settings.rate_limit_auth = 1
    settings.rate_limit_write = 1
    settings.rate_limit_read = 2
    settings.rate_limit_window_seconds = 30
    now = 100.0
    monkeypatch.setattr(rate_limit, "monotonic", lambda: now)
    with TestClient(app) as client:
        assert client.post("/auth/login", json={}).status_code == 422
        blocked = client.post("/auth/password", json={})
        assert blocked.status_code == 429
        assert blocked.headers["retry-after"] == "30"
        assert blocked.json()["code"] == "RATE_LIMITED"
        assert blocked.json()["params"] == {"retry_after": 30}
        assert client.post("/brands").status_code == 401
        assert client.post("/categories").status_code == 429
        assert client.get("/").status_code == 200
        assert client.get("/").status_code == 200
        assert client.get("/").status_code == 429
        now += 30
        assert client.get("/").status_code == 200
        assert client.post("/auth/login", json={}).status_code == 422


def test_unavailable_redis_keeps_catalog_available_and_limits_active(app: FastAPI) -> None:
    app.state.settings.redis_url = SecretStr("redis://127.0.0.1:1/0")
    app.state.settings.rate_limit_read = 1
    with TestClient(app) as client:
        assert client.get("/catalog/facets").status_code == 200
        assert client.get("/catalog/facets").status_code == 429


@pytest.mark.skipif(not os.getenv("TEST_REDIS_URL"), reason="Requires an isolated TEST_REDIS_URL")
def test_vercel_preview_separates_counters_and_catalog_from_production(
    database_url: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    redis_url = os.environ["TEST_REDIS_URL"]
    address = (str(uuid4()), 5000)
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("JWT_SECRET", uuid4().hex)
    with Redis.from_url(redis_url) as redis:
        for environment in ("production", "preview"):
            monkeypatch.setenv("VERCEL_ENV", environment)
            settings = Settings(_env_file=None, database_url=database_url, redis_url=redis_url, rate_limit_read=1)
            assert settings.cookie_secure
            with TestClient(create_app(settings), client=address) as client:
                assert client.get("/catalog/facets").status_code == 200
                assert client.get("/catalog/facets").status_code == 429
                assert redis.exists(f"s-store:{environment}:catalog:v1:generation")


@pytest.mark.skipif(not os.getenv("TEST_REDIS_URL"), reason="Requires an isolated TEST_REDIS_URL")
def test_redis_counters_are_shared_between_workers(database_url: str) -> None:
    settings = Settings(
        _env_file=None, database_url=database_url, redis_url=os.environ["TEST_REDIS_URL"], rate_limit_auth=1
    )
    address = (str(uuid4()), 5000)
    with (
        TestClient(create_app(settings), client=address) as first,
        TestClient(create_app(settings), client=address) as second,
    ):
        assert first.post("/auth/login", json={}).status_code == 422
        blocked = second.post("/auth/login", json={})
        assert blocked.status_code == 429
        assert 0 < int(blocked.headers["retry-after"]) <= settings.rate_limit_window_seconds


@pytest.mark.skipif(not os.getenv("TEST_REDIS_URL"), reason="Requires an isolated TEST_REDIS_URL")
def test_cache_is_scoped_expires_and_is_invalidated_on_catalog_writes(
    app: FastAPI, database_url: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    from integration.catalog.test_sneakers_api import make_publishable

    asyncio.run(seed_user(database_url, ADMIN_EMAIL, Role.ADMIN))
    app.state.settings.redis_url = SecretStr(os.environ["TEST_REDIS_URL"])
    with Redis.from_url(os.environ["TEST_REDIS_URL"]) as redis, TestClient(app, client=(str(uuid4()), 5000)) as client:
        login(client, ADMIN_EMAIL)
        brand = client.post("/brands", json={"name": "Nike"}).json()
        category = client.post("/categories", json={"name": "Running"}).json()
        item = make_publishable(client, {"brand_id": brand["id"], "category_id": category["id"]})
        key = "s-store:development:catalog:v1:generation"
        current = redis.get(key)
        assert current

        def entries() -> list[bytes]:
            return list(redis.scan_iter(match=key.removesuffix("generation") + current.decode() + ":*"))

        assert client.get("/sneakers").json()["total"] == 1
        assert client.get("/catalog/sneakers/air-max-90").status_code == 404
        assert not entries()
        assert client.get("/catalog/sneakers").json()["total"] == 0
        assert len(entries()) == 1

        async def no_query(*args, **kwargs):
            pytest.fail("A cache hit must not reload sneakers")

        with monkeypatch.context() as isolated:
            isolated.setattr(ListSneakers, "execute", no_query)
            assert client.get("/catalog/sneakers").json()["total"] == 0
        assert client.post(f"/sneakers/{item['id']}/publish").status_code == 200
        assert redis.get(key) != current
        current = redis.get(key)
        assert client.get("/catalog/sneakers").json()["total"] == 1
        assert client.get("/catalog/sneakers?q=other").json()["total"] == 0
        assert client.get("/catalog/sneakers/air-max-90").status_code == 200
        assert client.get("/catalog/facets").status_code == 200
        assert len(entries()) == 4
        assert all(0 < redis.ttl(entry) <= app.state.settings.catalog_cache_ttl_seconds for entry in entries())
        assert client.post(f"/sneakers/{item['id']}/archive").status_code == 200
        assert client.get("/catalog/sneakers").json()["total"] == 0
        assert client.get("/catalog/sneakers/air-max-90").status_code == 404
