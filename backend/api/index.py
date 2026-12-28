"""
Vercel Serverless ASGI entrypoint for the AI Job Copilot FastAPI backend.

Vercel's @vercel/python builder imports `app` from `api/index.py`.
Configure your Vercel project with Root Directory = `backend`.
"""
import os
import sys
from pathlib import Path

BACKEND_ROOT = str(Path(__file__).resolve().parent.parent)
if BACKEND_ROOT not in sys.path:
    sys.path.insert(0, BACKEND_ROOT)

# Ensure serverless-safe defaults before importing the FastAPI app
os.environ.setdefault("DISABLE_BACKGROUND_SCHEDULER", "true")

from main import app  # noqa: E402, F401
