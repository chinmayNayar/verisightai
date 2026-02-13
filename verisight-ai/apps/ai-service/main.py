import os

from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field


app = FastAPI(title="VeriSight AI Model Service", version="0.1.0")

frontend_origin = os.getenv("FRONTEND_ORIGIN", "http://localhost:3000")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[frontend_origin],
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "X-API-Key", "Accept"],
)


class InferRequest(BaseModel):
    """
    Strongly-typed input for model inference.
    """

    video_id: str = Field(..., max_length=128)
    features: dict = Field(default_factory=dict)


class InferResponse(BaseModel):
    ok: bool
    prediction: str


class AnalyzeJsonRequest(BaseModel):
    video_id: str = Field(..., max_length=256)
    s3_url: str = ""
    frames_count: int = 0
    audio_file: str = ""
    frames_dir: str = ""


@app.middleware("http")
async def security_headers(request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "no-referrer")
    response.headers.setdefault("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload")
    return response


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.post("/infer", response_model=InferResponse)
async def infer(payload: InferRequest):
    """
    Stub inference endpoint. In production, validate JWT / internal auth here
    and run the actual PyTorch model.
    """

    if not payload.video_id.strip():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="video_id is required")

    # TODO: real model call
    return InferResponse(ok=True, prediction="stub")


@app.post("/analyze/json")
async def analyze_json(payload: AnalyzeJsonRequest):
    """
    Stub for video authenticity analysis. Frontend and API call this.
    Returns a stub result; in production run the real model.
    """
    return {
        "status": "completed",
        "ai_probability": 0.5,
        "confidence": 0.85,
        "explanation": "Stub analysis complete.",
        "frame_scores": [0.5, 0.52, 0.48],
        "frame_score_avg": 0.5,
        "audio_score": 0.5,
    }


@app.get("/videos/{video_id}/result")
async def get_video_result(video_id: str):
    """
    Stub: return a completed result for any video_id (e.g. after polling).
    """
    return {
        "status": "completed",
        "ai_probability": 0.5,
        "confidence": 0.85,
        "explanation": "Stub analysis complete.",
        "frame_scores": [0.5, 0.52, 0.48],
        "frame_score_avg": 0.5,
        "audio_score": 0.5,
    }

