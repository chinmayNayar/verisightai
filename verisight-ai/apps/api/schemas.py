from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field, HttpUrl


class ApiKeyCreateRequest(BaseModel):
    label: Optional[str] = Field(None, description="Human-friendly label for this API key")
    name: Optional[str] = Field(None, description="Alias for label (dashboard sends this)")
    plan: str = Field("free", description="Plan name: free | starter | pro | enterprise")

    def get_label(self) -> str:
        return (self.label or self.name or "My API Key").strip() or "My API Key"


class ApiKeyResponse(BaseModel):
    id: int
    label: str
    key: str
    plan: str
    rate_limit_per_minute: int
    blocked: bool
    total_calls: int
    created_at: datetime
    last_used_at: Optional[datetime]

    class Config:
        from_attributes = True


class ScanRequest(BaseModel):
    """
    Public API payload for starting a scan.
    For simplicity this calls into the AI service using the provided S3 URL.
    """

    video_id: str = Field(..., description="Your internal video identifier")
    s3_url: HttpUrl = Field(..., description="S3 URL or signed URL to the video")


class ScanResult(BaseModel):
    ai_probability: float
    confidence: float
    explanation: str
    frame_scores: list[float] = Field(default_factory=list)
    frame_score_avg: float
    audio_score: float

