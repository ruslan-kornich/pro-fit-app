from functools import lru_cache

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    PROJECT_NAME: str = "ProFit API"
    API_PREFIX: str = "/api"

    ASYNC_DATABASE_URL: str = "postgresql+asyncpg://admin:admin@localhost:5432/profit"

    JWT_SECRET: str = "your-secret-key-change-in-production"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    OPENAI_API_KEY: str = ""
    OPENAI_VISION_MODEL: str = "gpt-6.1-sol"
    OPENAI_CHAT_MODEL: str = "gpt-6-luna"
    # GPT-6 models default to medium effort, whose reasoning tokens count against
    # max_completion_tokens and can leave the answer empty. gpt-6-luna accepts
    # none; gpt-6.1-sol starts at low. Leave empty for gpt-4o and other models
    # without reasoning support.
    OPENAI_VISION_REASONING_EFFORT: str = "low"
    OPENAI_CHAT_REASONING_EFFORT: str = "none"

    GEMINI_API_KEY: str = ""
    GEMINI_VISION_MODEL: str = "gemini-3.6-flash"
    GEMINI_CHAT_MODEL: str = "gemini-3.6-flash"
    # Tokens spent per image: low=280, medium=560, high=1120, ultra_high=2240.
    # ultra_high can only be set per media part, which is how we send it.
    GEMINI_MEDIA_RESOLUTION: str = "ultra_high"
    # Ask Gemini for a JSON schema-constrained answer instead of relying on the
    # prompt alone. Disable if a model rejects the schema.
    GEMINI_USE_STRUCTURED_OUTPUT: bool = True

    # Provider used first for AI calls, and the one used when it fails.
    AI_PROVIDER: str = "openai"
    AI_FALLBACK_PROVIDER: str = "openai"

    USDA_API_KEY: str = "GD3XPe1zDwgG3pq9q3KaQXYjYnQwsqUA5LhXIh7E"
    USDA_API_URL: str = "https://api.nal.usda.gov/fdc/v1/foods/search"

    UPLOAD_DIR: str = "uploads"
    MAX_UPLOAD_SIZE: int = 10 * 1024 * 1024  # 10MB

    # Uploads go to an S3-compatible bucket when S3_BUCKET is set, otherwise
    # to UPLOAD_DIR on the local filesystem.
    S3_BUCKET: str = ""
    S3_ENDPOINT_URL: str = ""
    S3_ACCESS_KEY_ID: str = ""
    S3_SECRET_ACCESS_KEY: str = ""
    S3_REGION: str = "us-east-1"
    S3_ADDRESSING_STYLE: str = "path"
    # Set for a public bucket to serve stable, cacheable URLs; when empty the
    # app hands out short-lived presigned URLs instead.
    S3_PUBLIC_BASE_URL: str = ""
    S3_PRESIGNED_URL_TTL: int = 3600

    class Config:
        env_file = ".env"
        extra = "ignore"


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
