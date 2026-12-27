"""Bootstrap the local catalog and user administrators without resetting existing accounts."""

import asyncio
import os

from shared.infrastructure.persistence.database import create_engine, create_session_factory
from sqlalchemy.engine import make_url

from s_store_backend.config.settings import Environment, get_settings
from s_store_backend.identity.domain.entities.user import User
from s_store_backend.identity.domain.value_objects.email import Email
from s_store_backend.identity.domain.value_objects.password import validate_password
from s_store_backend.identity.domain.value_objects.role import Role
from s_store_backend.identity.infrastructure.persistence.user_repository import SqlAlchemyUserRepository
from s_store_backend.identity.infrastructure.security.argon2_password_hasher import Argon2PasswordHasher

ACCOUNTS = (
    ("admin@s-store.local", "Gestión del catálogo", Role.ADMIN, "SEED_ADMIN_PASSWORD"),
    ("owner@s-store.local", "Gestión de usuarios", Role.SUPER_ADMIN, "SEED_OWNER_PASSWORD"),
)


async def seed_accounts(database_url: str) -> None:
    engine = create_engine(database_url)
    try:
        async with create_session_factory(engine).begin() as session:
            repository = SqlAlchemyUserRepository(session)
            hasher = Argon2PasswordHasher()
            for address, name, role, password_key in ACCOUNTS:
                email = Email(address)
                if await repository.get_by_email(email) is not None:
                    continue
                password = validate_password(os.environ[password_key])
                await repository.save(User.create(email, name, hasher.hash(password), role))
    finally:
        await engine.dispose()


def main() -> None:
    settings = get_settings()
    url = make_url(settings.async_database_url)
    if (
        settings.app_env != Environment.DEVELOPMENT
        or url.host not in {"localhost", "127.0.0.1", "::1"}
        or url.database != "s_store_dev"
    ):
        raise SystemExit("seed-dev requires a local s_store_dev database in development mode")
    asyncio.run(seed_accounts(settings.async_database_url))
