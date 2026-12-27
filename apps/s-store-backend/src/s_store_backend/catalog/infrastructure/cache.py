from collections.abc import Awaitable, Callable
from hashlib import sha256
from uuid import uuid4

from pydantic import BaseModel, ValidationError
from redis.asyncio import Redis
from redis.exceptions import RedisError


class CatalogCache:
    """Only stores validated public DTOs. A new generation expires all queries and in-flight fills."""

    def __init__(self, redis: Redis | None, namespace: str, ttl: int) -> None:
        self._redis = redis
        self._prefix = f"s-store:{namespace}:catalog:v1"
        self._generation = f"{self._prefix}:generation"
        self._ttl = ttl
        self._pending_invalidation = False

    async def invalidate(self) -> None:
        if self._redis is None:
            return
        try:
            await self._redis.set(self._generation, uuid4().hex)
            self._pending_invalidation = False
        except RedisError:
            # Retry before the next read if a write committed during an outage.
            self._pending_invalidation = True

    async def get_or_load[T: BaseModel](
        self, identifier: str, model: type[T], load: Callable[[], Awaitable[T]]
    ) -> T:
        if self._redis is None:
            return await load()
        if self._pending_invalidation:
            await self.invalidate()
            if self._pending_invalidation:
                return await load()
        try:
            generation = await self._redis.get(self._generation)
            if generation is None:
                # A random generation prevents stale entries resurfacing after Redis eviction.
                await self._redis.set(self._generation, uuid4().hex, nx=True)
                generation = await self._redis.get(self._generation)
            if generation is None:
                return await load()
            key = f"{self._prefix}:{generation.decode()}:{sha256(identifier.encode()).hexdigest()}"
            value = await self._redis.get(key)
            if value is not None:
                return model.model_validate_json(value)
        except (RedisError, UnicodeDecodeError):
            return await load()
        except ValidationError:
            pass

        response = await load()
        try:
            await self._redis.set(key, response.model_dump_json(), ex=self._ttl)
        except RedisError:
            pass
        return response
