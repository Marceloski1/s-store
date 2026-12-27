import asyncio

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from s_store_backend.config.settings import Settings
from s_store_backend.identity.presentation import seed
from support.identity import login


def test_seed_creates_both_roles_and_preserves_passwords(
    app: FastAPI, database_url: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("SEED_ADMIN_PASSWORD", "test-catalog-password")
    monkeypatch.setenv("SEED_OWNER_PASSWORD", "test-owner-password")
    asyncio.run(seed.seed_accounts(database_url))
    monkeypatch.setenv("SEED_ADMIN_PASSWORD", "different-password")
    asyncio.run(seed.seed_accounts(database_url))

    with TestClient(app) as client:
        login(client, "admin@s-store.local", "test-catalog-password")
        assert client.get("/auth/me").json()["role"] == "ADMIN"
        login(client, "owner@s-store.local", "test-owner-password")
        assert client.get("/auth/me").json()["role"] == "SUPER_ADMIN"


@pytest.mark.parametrize(
    ("environment", "database"),
    [
        ("production", "localhost/s_store_dev"),
        ("development", "remote.example/s_store_dev"),
        ("development", "localhost/another_database"),
    ],
)
def test_seed_refuses_nonlocal_or_production_database(
    environment: str, database: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    settings = Settings(
        app_env=environment, database_url=f"postgresql://{database}", jwt_secret="test-only", _env_file=None
    )
    monkeypatch.setattr(seed, "get_settings", lambda: settings)
    with pytest.raises(SystemExit, match="local s_store_dev"):
        seed.main()
