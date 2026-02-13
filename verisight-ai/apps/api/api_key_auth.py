import logging
import time
from typing import Optional

import httpx
from fastapi import Depends, Header, HTTPException, Request, status
from redis import Redis
from sqlalchemy.orm import Session

from config import get_settings
from db import get_db
from models import ApiKey, ApiUsageLog


logger = logging.getLogger(__name__)
settings = get_settings()


def get_redis_client() -> Optional[Redis]:
    try:
        client = Redis.from_url(settings.REDIS_URL, decode_responses=True)
        client.ping()
        return client
    except Exception as exc:
        logger.warning("Redis unavailable for rate limiting: %s", exc)
        return None


redis_client = get_redis_client()


def admin_auth(x_admin_secret: str = Header(None)) -> None:
    """
    Very simple admin auth for managing API keys.
    Expects header: X-Admin-Secret: <ADMIN_API_SECRET>.
    """

    if not x_admin_secret or x_admin_secret != settings.ADMIN_API_SECRET:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Unauthorized")


class ApiKeyContext:
    def __init__(self, api_key: ApiKey):
        self.api_key = api_key


def api_key_dependency(
    request: Request,
    x_api_key: str = Header(..., alias="X-API-Key"),
    db: Session = Depends(get_db),
) -> ApiKeyContext:
    """
    Resolve and validate API key, enforce rate limiting and record basic usage.
    """

    api_key: ApiKey | None = db.query(ApiKey).filter(ApiKey.key == x_api_key).first()
    if api_key is None or api_key.blocked:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid API key")

    # Rate limiting: N requests per minute based on plan / explicit limit
    limit = api_key.rate_limit_per_minute
    if redis_client is not None:
        client_ip = request.client.host if request.client else "unknown"
        key = f"rl:{api_key.id}:{client_ip}"
        current = redis_client.get(key)
        if current is None:
            pipe = redis_client.pipeline()
            pipe.set(key, 1, ex=60)
            pipe.execute()
        else:
            count = int(current)
            if count >= limit:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Rate limit exceeded for this API key",
                )
            redis_client.incr(key)

    # Light abuse detection: if key already blocked, we would have rejected earlier.
    return ApiKeyContext(api_key=api_key)


async def log_api_usage(
    db: Session,
    api_key: ApiKey,
    request: Request,
    response_status: int,
    started_at: float,
    error_message: str | None = None,
) -> None:
    """
    Persist request log for usage/abuse analytics.
    """

    latency_ms = (time.time() - started_at) * 1000.0
    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")

    log = ApiUsageLog(
        api_key_id=api_key.id,
        path=request.url.path,
        status_code=response_status,
        latency_ms=latency_ms,
        ip=ip,
        user_agent=user_agent,
        success=200 <= response_status < 400,
        error_message=error_message,
    )
    db.add(log)

    # Increment counters
    api_key.total_calls += 1
    api_key.last_used_at = log.created_at

