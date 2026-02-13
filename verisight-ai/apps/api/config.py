import os
from functools import lru_cache

from pydantic import AnyHttpUrl
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """
    Central configuration for the public API.
    """

    ENV: str = os.getenv("ENV", "development")

    # Database
    DATABASE_URL: str = os.getenv(
        "API_DATABASE_URL",
        os.getenv("DATABASE_URL", "postgresql://verisight:verisight_password@localhost:5432/verisight_ai"),
    )

    # Redis for rate limiting (optional but recommended)
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://localhost:6379/0")

    # AI service base URL (internal)
    AI_BASE_URL: AnyHttpUrl = AnyHttpUrl(
        os.getenv("AI_BASE_URL", os.getenv("NEXT_PUBLIC_AI_BASE_URL", "http://localhost:8001"))
    )

    # Admin secret for managing API keys (simple protection for /api-keys endpoints)
    ADMIN_API_SECRET: str = os.getenv("ADMIN_API_SECRET", "changeme-admin-secret")

    # Default rate limits (requests per minute) by plan
    PLAN_LIMITS: dict = {
        "free": int(os.getenv("FREE_PLAN_RPM", "10")),
        "starter": int(os.getenv("STARTER_PLAN_RPM", "60")),
        "pro": int(os.getenv("PRO_PLAN_RPM", "300")),
        "enterprise": int(os.getenv("ENTERPRISE_PLAN_RPM", "2000")),
    }

    class Config:
        env_file = ".env"
        case_sensitive = False


@lru_cache()
def get_settings() -> Settings:
    return Settings()

