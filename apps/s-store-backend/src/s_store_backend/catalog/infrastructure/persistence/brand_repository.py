from uuid import UUID

from shared.domain.pagination import Page, PageParams
from shared.domain.slug import Slug
from shared.infrastructure.persistence.pagination import paginate
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from s_store_backend.catalog.domain.entities.brand import Brand
from s_store_backend.catalog.domain.repositories.reference_filters import ReferenceFilters, ReferenceSort
from s_store_backend.catalog.infrastructure.persistence.models import BrandModel


class SqlAlchemyBrandRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def save(self, brand: Brand) -> None:
        await self._session.merge(BrandModel(id=brand.id, name=brand.name, slug=brand.slug.value))

    async def get(self, brand_id: UUID) -> Brand | None:
        model = await self._session.get(BrandModel, brand_id)
        return _to_entity(model) if model is not None else None

    async def get_by_slug(self, slug: Slug) -> Brand | None:
        model = await self._session.scalar(select(BrandModel).where(BrandModel.slug == slug.value))
        return _to_entity(model) if model is not None else None

    async def paginate(
        self, params: PageParams, filters: ReferenceFilters = ReferenceFilters()
    ) -> Page[Brand]:
        query = select(BrandModel)
        if term := (filters.q or "").strip():
            query = query.where(
                or_(
                    BrandModel.name.icontains(term, autoescape=True),
                    BrandModel.slug.icontains(term, autoescape=True),
                )
            )
        column = BrandModel.slug if filters.sort == ReferenceSort.SLUG else BrandModel.name
        query = query.order_by(column.desc() if filters.descending else column.asc(), BrandModel.id)
        return await paginate(self._session, query, params, _to_entity)

    async def delete(self, brand: Brand) -> None:
        model = await self._session.get(BrandModel, brand.id)
        if model is not None:
            await self._session.delete(model)


def _to_entity(model: BrandModel) -> Brand:
    return Brand(id=model.id, name=model.name, slug=Slug(model.slug))
