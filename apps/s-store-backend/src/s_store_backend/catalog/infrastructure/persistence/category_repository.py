from uuid import UUID

from shared.domain.pagination import Page, PageParams
from shared.domain.slug import Slug
from shared.infrastructure.persistence.pagination import paginate
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from s_store_backend.catalog.domain.entities.category import Category
from s_store_backend.catalog.domain.repositories.reference_filters import ReferenceFilters, ReferenceSort
from s_store_backend.catalog.infrastructure.persistence.models import CategoryModel


class SqlAlchemyCategoryRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def save(self, category: Category) -> None:
        await self._session.merge(CategoryModel(id=category.id, name=category.name, slug=category.slug.value))

    async def get(self, category_id: UUID) -> Category | None:
        model = await self._session.get(CategoryModel, category_id)
        return _to_entity(model) if model is not None else None

    async def get_by_slug(self, slug: Slug) -> Category | None:
        model = await self._session.scalar(select(CategoryModel).where(CategoryModel.slug == slug.value))
        return _to_entity(model) if model is not None else None

    async def paginate(
        self, params: PageParams, filters: ReferenceFilters = ReferenceFilters()
    ) -> Page[Category]:
        query = select(CategoryModel)
        if term := (filters.q or "").strip():
            query = query.where(
                or_(
                    CategoryModel.name.icontains(term, autoescape=True),
                    CategoryModel.slug.icontains(term, autoescape=True),
                )
            )
        column = CategoryModel.slug if filters.sort == ReferenceSort.SLUG else CategoryModel.name
        query = query.order_by(column.desc() if filters.descending else column.asc(), CategoryModel.id)
        return await paginate(self._session, query, params, _to_entity)

    async def delete(self, category: Category) -> None:
        model = await self._session.get(CategoryModel, category.id)
        if model is not None:
            await self._session.delete(model)


def _to_entity(model: CategoryModel) -> Category:
    return Category(id=model.id, name=model.name, slug=Slug(model.slug))
