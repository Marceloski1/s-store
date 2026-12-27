from dataclasses import dataclass
from enum import StrEnum
from typing import Protocol
from uuid import UUID

from shared.domain.pagination import Page, PageParams

from s_store_backend.identity.domain.entities.user import User
from s_store_backend.identity.domain.value_objects.email import Email
from s_store_backend.identity.domain.value_objects.role import Role


class UserSort(StrEnum):
    NAME = "NAME"
    EMAIL = "EMAIL"
    ROLE = "ROLE"
    CREATED_AT = "CREATED_AT"


@dataclass(frozen=True, slots=True)
class UserFilters:
    q: str | None = None
    sort: UserSort = UserSort.NAME
    descending: bool = False
    role: Role | None = None
    is_active: bool | None = None


class UserRepository(Protocol):
    async def save(self, user: User) -> None: ...

    async def get(self, user_id: UUID) -> User | None: ...

    async def get_by_email(self, email: Email) -> User | None: ...

    async def paginate(self, params: PageParams, filters: UserFilters = UserFilters()) -> Page[User]: ...

    async def delete(self, user: User) -> None: ...
