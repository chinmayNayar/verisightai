import logging
import os
import time
import uuid

import httpx
from fastapi import Depends, FastAPI, File, HTTPException, Request, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.types import ASGIApp
from sqlalchemy.orm import Session

from config import get_settings
from db import get_db, init_db
from models import ApiKey, VideoScan
from schemas import ApiKeyCreateRequest, ApiKeyResponse, ScanRequest, ScanResult
from api_key_auth import admin_auth, api_key_dependency, ApiKeyContext, log_api_usage


settings = get_settings()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s - %(message)s",
)
logger = logging.getLogger("verisight_api")

app = FastAPI(
    title="VeriSight AI Public API",
    version="0.2.0",
    description="Public API for programmatic access to VeriSight AI video authenticity scans.",
)

frontend_origin = os.getenv("FRONTEND_ORIGIN", "http://localhost:3000")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[frontend_origin],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "X-API-Key", "X-Admin-Secret", "Accept"],
)


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """
    Set security-related HTTP headers (helmet-style).
    """

    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        # Basic hardening headers
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("X-XSS-Protection", "1; mode=block")
        response.headers.setdefault("Referrer-Policy", "no-referrer")
        response.headers.setdefault("Permissions-Policy", "geolocation=(), microphone=(), camera=()")
        # Encourage HTTPS usage
        response.headers.setdefault("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload")
        return response


app.add_middleware(SecurityHeadersMiddleware)


@app.middleware("http")
async def global_error_masking_middleware(request: Request, call_next):
    """
    Catch-all error handler that ensures we don't leak stack traces to clients.
    Errors are still logged via the logger.
    """

    try:
        response = await call_next(request)
        return response
    except HTTPException:
        # Let FastAPI's normal handler format these (we raise them intentionally)
        raise
    except Exception as exc:
        logger.exception("Unhandled error: %s", exc)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"detail": "Internal server error"},
        )


@app.on_event("startup")
def on_startup() -> None:
    logger.info("Initializing database for VeriSight API")
    init_db()


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.post("/videos/upload")
async def upload_video(file: UploadFile = File(..., alias="file"), db: Session = Depends(get_db)):
    """
    Accept video upload via multipart/form-data (field name: file).
    Creates a scan record and returns video_id and s3_url for downstream processing.
    """
    if not file.content_type or not file.content_type.startswith("video/"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File must be a video (e.g. video/mp4)",
        )
    video_id = str(uuid.uuid4())
    s3_url = f"file:///uploads/{video_id}"
    try:
        await file.read()
    except Exception:
        pass
    scan = VideoScan(video_id=video_id, s3_url=s3_url, status="queued")
    db.add(scan)
    db.flush()
    return {"video_id": video_id, "s3_url": s3_url}


@app.get("/")
async def root():
    return {"message": "VeriSight AI backend is running"}


# ----------------------------
# Admin API key management
# ----------------------------


@app.post("/api-keys", response_model=ApiKeyResponse, dependencies=[Depends(admin_auth)])
def create_api_key(payload: ApiKeyCreateRequest, db: Session = Depends(get_db)) -> ApiKeyResponse:
    """
    Generate a new API key for public usage.
    Protected by X-Admin-Secret header.
    Accepts 'label' or 'name' in body.
    """

    plan = (payload.plan or "free").lower()
    if plan not in settings.PLAN_LIMITS:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid plan name")

    key = ApiKey.generate_key()
    api_key = ApiKey(
        key=key,
        label=payload.get_label(),
        plan=plan,
        rate_limit_per_minute=settings.PLAN_LIMITS[plan],
    )
    db.add(api_key)
    db.flush()  # populate api_key.id

    logger.info("Created API key %s for plan %s", api_key.id, plan)
    return ApiKeyResponse.model_validate(api_key)


@app.get("/api-keys", response_model=list[ApiKeyResponse], dependencies=[Depends(admin_auth)])
def list_api_keys(db: Session = Depends(get_db)) -> list[ApiKeyResponse]:
    keys = db.query(ApiKey).order_by(ApiKey.created_at.desc()).all()
    return [ApiKeyResponse.model_validate(k) for k in keys]


@app.delete("/api-keys/{api_key_id}", dependencies=[Depends(admin_auth)])
def delete_api_key(api_key_id: int, db: Session = Depends(get_db)) -> dict:
    api_key = db.query(ApiKey).filter(ApiKey.id == api_key_id).first()
    if not api_key:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="API key not found")
    db.delete(api_key)
    return {"deleted": True}


# ----------------------------
# Video scans (dashboard)
# ----------------------------


@app.post("/videos/{video_id}/process", response_model=ScanResult)
async def process_video(
    video_id: str,
    request: Request,
    db: Session = Depends(get_db),
    api_key_ctx: ApiKeyContext = Depends(api_key_dependency),
):
    """
    Run AI analysis on an uploaded video. Requires X-API-Key.
    Updates the scan record and returns the result.
    """
    scan = db.query(VideoScan).filter(VideoScan.video_id == video_id).first()
    if not scan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Video not found")
    if scan.status not in ("queued", "processing"):
        return ScanResult(
            ai_probability=scan.ai_probability or 0.5,
            confidence=scan.confidence or 0.0,
            explanation=scan.explanation or "Already completed",
            frame_scores=scan.frame_scores,
            frame_score_avg=scan.frame_score_avg or 0.5,
            audio_score=scan.audio_score or 0.0,
        )
    scan.status = "processing"
    scan.api_key_id = api_key_ctx.api_key.id
    db.flush()
    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(
                f"{settings.AI_BASE_URL}/analyze/json",
                json={"video_id": video_id, "s3_url": scan.s3_url, "frames_count": 0, "audio_file": "", "frames_dir": ""},
            )
        if resp.status_code >= 400:
            scan.status = "failed"
            raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="AI service error")
        data = resp.json()
        scan.status = "completed"
        scan.ai_probability = data.get("ai_probability", 0.5)
        scan.confidence = data.get("confidence", 0.0)
        scan.explanation = data.get("explanation") or "Analysis complete"
        scan.frame_scores_json = __import__("json").dumps(data.get("frame_scores", []))
        scan.frame_score_avg = data.get("frame_score_avg", 0.5)
        scan.audio_score = data.get("audio_score", 0.0)
        return ScanResult(
            ai_probability=scan.ai_probability,
            confidence=scan.confidence,
            explanation=scan.explanation or "",
            frame_scores=data.get("frame_scores", []),
            frame_score_avg=scan.frame_score_avg or 0.5,
            audio_score=scan.audio_score or 0.0,
        )
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Process video error: %s", exc)
        scan.status = "failed"
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Processing failed")


@app.get("/videos/scans")
def list_scans(db: Session = Depends(get_db)):
    """Return all scans for dashboard history."""
    scans = db.query(VideoScan).order_by(VideoScan.created_at.desc()).all()
    return {
        "scans": [
            {
                "id": str(s.id),
                "video_id": s.video_id,
                "s3_url": s.s3_url,
                "status": s.status,
                "ai_probability": s.ai_probability,
                "confidence": s.confidence,
                "explanation": s.explanation,
                "frame_scores": s.frame_scores,
                "created_at": s.created_at.isoformat() if s.created_at else None,
                "updated_at": s.updated_at.isoformat() if s.updated_at else None,
            }
            for s in scans
        ]
    }


def _make_pdf_report(scan: VideoScan) -> bytes:
    """Generate a one-page PDF report for the scan."""
    import io
    from reportlab.lib.pagesizes import letter
    from reportlab.pdfgen import canvas
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=letter)
    c.setFont("Helvetica", 16)
    c.drawString(72, 720, "VeriSight AI Forensic Report")
    c.setFont("Helvetica", 11)
    y = 680
    for line in [
        f"Video ID: {scan.video_id}",
        f"Status: {scan.status}",
        f"AI Probability: {(scan.ai_probability or 0) * 100:.1f}%",
        f"Confidence: {(scan.confidence or 0) * 100:.1f}%",
        "",
        (scan.explanation or "N/A")[:500],
    ]:
        c.drawString(72, y, line[:80])
        y -= 20
    c.save()
    buf.seek(0)
    return buf.read()


@app.get("/videos/{video_id}/report")
def get_video_report(video_id: str, db: Session = Depends(get_db)):
    """Return a PDF report for the scan (stub or generated)."""
    scan = db.query(VideoScan).filter(VideoScan.video_id == video_id).first()
    if not scan:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Video not found")
    # Minimal PDF: binary placeholder so browser gets a download
    body = _make_pdf_report(scan)
    return Response(content=body, media_type="application/pdf", headers={"Content-Disposition": f'attachment; filename="report-{video_id}.pdf"'})


@app.post("/api/scan", response_model=ScanResult)
async def scan_video(
    payload: ScanRequest,
    request: Request,
    db: Session = Depends(get_db),
    api_key_ctx: ApiKeyContext = Depends(api_key_dependency),
):
    """
    Public entrypoint for scanning a video using an API key.

    Authentication:
    - Send `X-API-Key: <your_api_key>` header with the request.

    Body:
    - `video_id` - your internal identifier
    - `s3_url`   - S3 or signed URL to the video file
    """

    api_key = api_key_ctx.api_key
    started_at = time.time()

    try:
        # Forward to AI service (expects JSON). Adjust path/contract as needed.
        async with httpx.AsyncClient(timeout=60.0) as client:
            resp = await client.post(
                f"{settings.AI_BASE_URL}/analyze/json",
                json={
                    "video_id": payload.video_id,
                    "s3_url": str(payload.s3_url),
                },
            )

        if resp.status_code >= 400:
            # Log usage with error
            await log_api_usage(
                db=db,
                api_key=api_key,
                request=request,
                response_status=resp.status_code,
                started_at=started_at,
                error_message=resp.text,
            )
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Downstream AI service error",
            )

        data = resp.json()
        result = ScanResult(
            ai_probability=data.get("ai_probability", 0.5),
            confidence=data.get("confidence", 0.0),
            explanation=data.get("explanation", "Analysis complete"),
            frame_scores=data.get("frame_scores", []),
            frame_score_avg=data.get("frame_score_avg", 0.5),
            audio_score=data.get("audio_score", 0.0),
        )

        await log_api_usage(
            db=db,
            api_key=api_key,
            request=request,
            response_status=200,
            started_at=started_at,
        )

        return result

    except HTTPException:
        # rethrow, already logged
        raise
    except Exception as exc:
        logger.exception("Unexpected error in /api/scan: %s", exc)
        await log_api_usage(
            db=db,
            api_key=api_key,
            request=request,
            response_status=500,
            started_at=started_at,
            error_message=str(exc),
        )
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Scan failed")


# ----------------------------
# API documentation helper
# ----------------------------


@app.get("/api/docs")
async def api_docs() -> dict:
    """
    Minimal JSON docs for public API usage.
    (Swagger UI is also available at /docs.)
    """

    return {
        "name": "VeriSight AI Public API",
        "auth": {
            "header": "X-API-Key",
            "description": "Include your API key in this header for all requests.",
        },
        "endpoints": {
            "POST /api/scan": {
                "description": "Run authenticity analysis on a video.",
                "headers": {"X-API-Key": "<your_api_key>"},
                "body": {
                    "video_id": "string - your internal ID",
                    "s3_url": "string - https://... S3 or signed URL",
                },
                "response": {
                    "ai_probability": "float 0..1",
                    "confidence": "float 0..1",
                    "explanation": "string",
                    "frame_scores": "number[]",
                    "frame_score_avg": "float",
                    "audio_score": "float",
                },
                "rate_limits": settings.PLAN_LIMITS,
            }
        },
    }

