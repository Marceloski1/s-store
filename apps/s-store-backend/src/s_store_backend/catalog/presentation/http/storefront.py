from dataclasses import replace
from typing import Annotated

from fastapi import APIRouter, Depends, Request
from shared.presentation.http.dependencies import PageParamsDep
from shared.presentation.http.schemas import PageResponse

from s_store_backend.catalog.application.dtos.sneaker import ListSneakersQuery
from s_store_backend.catalog.application.use_cases.sneaker import GetCatalogFacets, GetSneakerBySlug, ListSneakers
from s_store_backend.catalog.domain.value_objects.sneaker_status import SneakerStatus
from s_store_backend.catalog.presentation.http.dependencies import SneakerRepositoryDep
from s_store_backend.catalog.presentation.http.schemas import CatalogFacetsResponse, SneakerResponse
from s_store_backend.catalog.presentation.http.sneaker_queries import list_sneakers_query
from s_store_backend.presentation.http.errors import NOT_FOUND_RESPONSE, UNPROCESSABLE_RESPONSE

router = APIRouter(prefix="/catalog", tags=["catalog"])


@router.get("/sneakers", responses=UNPROCESSABLE_RESPONSE)
async def list_published_sneakers(
    request: Request,
    repository: SneakerRepositoryDep,
    page_params: PageParamsDep,
    query: Annotated[ListSneakersQuery, Depends(list_sneakers_query)],
) -> PageResponse[SneakerResponse]:
    async def load() -> PageResponse[SneakerResponse]:
        published = replace(query, status=SneakerStatus.ACTIVE.value)
        page = await ListSneakers(repository).execute(published, page_params)
        return PageResponse[SneakerResponse].from_page(page.map(SneakerResponse.model_validate))

    return await request.app.state.catalog_cache.get_or_load(
        f"list:{page_params!r}:{query!r}", PageResponse[SneakerResponse], load
    )


@router.get("/sneakers/{slug}", responses=NOT_FOUND_RESPONSE)
async def get_published_sneaker(request: Request, slug: str, repository: SneakerRepositoryDep) -> SneakerResponse:
    async def load() -> SneakerResponse:
        return SneakerResponse.model_validate(await GetSneakerBySlug(repository).execute(slug, published_only=True))

    return await request.app.state.catalog_cache.get_or_load(f"detail:{slug}", SneakerResponse, load)


@router.get("/facets")
async def get_catalog_facets(request: Request, repository: SneakerRepositoryDep) -> CatalogFacetsResponse:
    async def load() -> CatalogFacetsResponse:
        return CatalogFacetsResponse.model_validate(await GetCatalogFacets(repository).execute())

    return await request.app.state.catalog_cache.get_or_load("facets", CatalogFacetsResponse, load)
