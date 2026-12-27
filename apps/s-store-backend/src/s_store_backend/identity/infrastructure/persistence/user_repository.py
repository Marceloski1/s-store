from datetime import UTC, datetime
from uuid import UUID

from shared.domain.pagination import Page, PageParams
from shared.infrastructure.persistence.pagination import paginate
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from s_store_backend.identity.domain.entities.user import User
from s_store_backend.identity.domain.repositories.user_repository import UserFilters, UserSort
from s_store_backend.identity.domain.value_objects.email import Email
from s_store_backend.identity.infrastructure.persistence.models import UserModel


class SqlAlchemyUserRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def save(self, user: User) -> None:
        await self._session.merge(
            UserModel(
                id=user.id,
                email=user.email.value,
                name=user.name,
                password_hash=user.password_hash,
                role=user.role,
                is_active=user.is_active,
                created_at=user.created_at,
                updated_at=user.updated_at,
            )
        )

    async def get(self, user_id: UUID) -> User | None:
        model = await self._session.get(UserModel, user_id)
        return _to_entity(model) if model is not None else None

    async def get_by_email(self, email: Email) -> User | None:
        model = await self._session.scalar(select(UserModel).where(UserModel.email == email.value))
        return _to_entity(model) if model is not None else None

    async def paginate(self, params: PageParams, filters: UserFilters = UserFilters()) -> Page[User]:
        query = select(UserModel)
        if term := (filters.q or "").strip():
            query = query.where(
                or_(UserModel.name.icontains(term, autoescape=True), UserModel.email.icontains(term, autoescape=True))
            )
        if filters.role is not None:
            query = query.where(UserModel.role == filters.role)
        if filters.is_active is not None:
            query = query.where(UserModel.is_active.is_(filters.is_active))
        column = {
            UserSort.NAME: UserModel.name,
            UserSort.EMAIL: UserModel.email,
            UserSort.ROLE: UserModel.role,
            UserSort.CREATED_AT: UserModel.created_at,
        }[filters.sort]
        query = query.order_by(column.desc() if filters.descending else column.asc(), UserModel.id)
        return await paginate(self._session, query, params, _to_entity)

    async def delete(self, user: User) -> None:
        model = await self._session.get(UserModel, user.id)
        if model is not None:
            await self._session.delete(model)


def _as_utc(value: datetime) -> datetime:
    return value if value.tzinfo is not None else value.replace(tzinfo=UTC)


def _to_entity(model: UserModel) -> User:
    return User(
        id=model.id,
        email=Email(model.email),
        name=model.name,
        password_hash=model.password_hash,
        role=model.role,
        is_active=model.is_active,
        created_at=_as_utc(model.created_at),
        updated_at=_as_utc(model.updated_at),
    )
