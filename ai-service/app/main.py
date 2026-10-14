"""
UniSmart AI - FastAPI AI Service
Main application entry point
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import logging

from app.api.router import api_router
from app.core.config import settings

# Configure logging
logging.basicConfig(
    level=getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO),
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan events."""
    logger.info("🤖 UniSmart AI Service starting up...")
    logger.info(f"📡 Environment: {settings.APP_ENV}")
    logger.info(f"🧠 LLM Provider: {settings.LLM_PROVIDER}")
    yield
    logger.info("UniSmart AI Service shutting down...")


app = FastAPI(
    title="UniSmart AI Service",
    description="AI-Powered University Management & Decision Support System - AI Service",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs" if settings.APP_ENV == "development" else None,
    redoc_url="/redoc" if settings.APP_ENV == "development" else None,
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Backend service only; restrict in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount API routes
app.include_router(api_router, prefix="/api/v1")


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {
        "success": True,
        "message": "UniSmart AI Service is running",
        "version": "1.0.0",
        "environment": settings.APP_ENV,
    }
