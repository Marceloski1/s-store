from collections.abc import AsyncIterator

from fastapi import APIRouter, Depends, Request

from s_store_backend.catalog.presentation.http.brands import router as brands_router
from s_store_backend.catalog.presentation.http.categories import router as categories_router
from s_store_backend.catalog.presentation.http.colorways import router as colorways_router
from s_store_backend.catalog.presentation.http.images import router as images_router
from s_store_backend.catalog.presentation.http.sneakers import router as sneakers_router
from s_store_backend.catalog.presentation.http.storefront import router as storefront_router


async def invalidate_after_write(request: Request) -> AsyncIterator[None]:
    yield
    if request.method in {"POST", "PUT", "PATCH", "DELETE"}:
        await request.app.state.catalog_cache.invalidate()


router = APIRouter(dependencies=[Depends(invalidate_after_write, scope="function")])
router.include_router(brands_router)
router.include_router(categories_router)
router.include_router(sneakers_router)
router.include_router(colorways_router)
router.include_router(images_router)
router.include_router(storefront_router)
