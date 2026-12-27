from collections.abc import Callable

from sqlalchemy import Select, func
from sqlalchemy.ext.asyncio import AsyncSession

from shared.domain.pagination import Page, PageParams


async def paginate[M, T](
    session: AsyncSession,
    query: Select[tuple[M]],
    params: PageParams,
    to_entity: Callable[[M], T],
) -> Page[T]:
    """Apply the same filters to the count and the requested slice of an ordered query."""
    count = query.order_by(None).with_only_columns(func.count(), maintain_column_froms=True)
    total = await session.scalar(count) or 0
    models = await session.scalars(query.offset(params.offset).limit(params.size))
    return Page(items=[to_entity(model) for model in models], total=total, page=params.page, size=params.size)
