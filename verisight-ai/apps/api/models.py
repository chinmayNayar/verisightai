from datetime import datetime
import json
import secrets

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import declarative_base, relationship


Base = declarative_base()


class ApiKey(Base):
    """
    Public API keys used by external clients.
    """

    __tablename__ = "api_keys"

    id = Column(Integer, primary_key=True, index=True)
    key = Column(String(64), unique=True, index=True, nullable=False)
    label = Column(String(128), nullable=False)
    plan = Column(String(32), nullable=False, default="free")  # free | starter | pro | enterprise
    rate_limit_per_minute = Column(Integer, nullable=False)
    blocked = Column(Boolean, nullable=False, default=False)
    total_calls = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    last_used_at = Column(DateTime, nullable=True)

    usage_logs = relationship("ApiUsageLog", back_populates="api_key", cascade="all, delete-orphan")

    @staticmethod
    def generate_key() -> str:
        # 32 bytes -> 64 hex characters
        return secrets.token_hex(32)


class ApiUsageLog(Base):
    """
    Per-request usage logging for observability and abuse detection.
    """

    __tablename__ = "api_usage_logs"

    id = Column(Integer, primary_key=True, index=True)
    api_key_id = Column(Integer, ForeignKey("api_keys.id"), nullable=False)
    path = Column(String(128), nullable=False)
    status_code = Column(Integer, nullable=False)
    latency_ms = Column(Float, nullable=False)
    ip = Column(String(64), nullable=True)
    user_agent = Column(String(256), nullable=True)
    success = Column(Boolean, nullable=False, default=True)
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    api_key = relationship("ApiKey", back_populates="usage_logs")


class VideoScan(Base):
    """
    Stores video upload and scan results for dashboard history and reports.
    """

    __tablename__ = "video_scans"

    id = Column(Integer, primary_key=True, index=True)
    video_id = Column(String(64), unique=True, index=True, nullable=False)
    s3_url = Column(String(512), nullable=False)
    status = Column(String(32), nullable=False, default="queued")  # queued | processing | completed | failed
    api_key_id = Column(Integer, ForeignKey("api_keys.id"), nullable=True)
    ai_probability = Column(Float, nullable=True)
    confidence = Column(Float, nullable=True)
    explanation = Column(Text, nullable=True)
    frame_scores_json = Column(Text, nullable=True)  # JSON array as string
    frame_score_avg = Column(Float, nullable=True)
    audio_score = Column(Float, nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    @property
    def frame_scores(self) -> list:
        if not self.frame_scores_json:
            return []
        try:
            return json.loads(self.frame_scores_json)
        except Exception:
            return []

