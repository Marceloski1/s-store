from collections import OrderedDict
from hashlib import sha256
from math import ceil
from time import monotonic

from fastapi import Request
from redis.asyncio import Redis
from redis.exceptions import RedisError

from s_store_backend.config.settings import Settings


class RateLimiter:
    """Fixed windows per application, IP and traffic class. Redis is shared across workers."""

    def __init__(self, redis: Redis | None, settings: Settings) -> None:
        self._redis = redis
        self._prefix = f"s-store:{settings.redis_namespace}:limits"
        self._seconds = settings.rate_limit_window_seconds
        self._limits = {
            "auth": settings.rate_limit_auth,
            "read": settings.rate_limit_read,
            "write": settings.rate_limit_write,
        }
        self._local: OrderedDict[str, tuple[int, float]] = OrderedDict()

    def _local_hit(self, key: str) -> tuple[int, int]:
        # No await while changing the fallback counter on the worker's event loop.
        now = monotonic()
        hits, end = self._local.pop(key, (0, 0.0))
        if now >= end:
            hits, end = 0, now + self._seconds
        self._local[key] = hits + 1, end
        if len(self._local) > 10_000:
            self._local.popitem(last=False)
        return hits + 1, ceil(end - now)

    async def _hit(self, key: str) -> tuple[int, int]:
        if self._redis is not None:
            try:
                async with self._redis.pipeline(transaction=True) as pipe:
                    pipe.incr(key).expire(key, self._seconds, nx=True).ttl(key)
                    count, _, ttl = await pipe.execute()
                    return count, max(1, ttl)
            except RedisError:
                pass
        return self._local_hit(key)

    async def retry_after(self, request: Request) -> int | None:
        # Uvicorn resolves the address for trusted proxies. Do not parse client-supplied headers here.
        address = request.client.host if request.client else "unknown"
        if request.method == "POST" and request.url.path.rstrip("/") in {"/auth/login", "/auth/password"}:
            group = "auth"
        elif request.method in {"GET", "HEAD", "OPTIONS"}:
            group = "read"
        else:
            group = "write"
        key = f"{self._prefix}:{group}:{sha256(address.encode()).hexdigest()}"
        count, remaining = await self._hit(key)
        return remaining if count > self._limits[group] else None
