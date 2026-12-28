"""
Vercel Serverless ASGI entrypoint for the AI Job Copilot FastAPI backend.
Lives at backend root (outside backend/api/) so Vercel's loader never shadows
the `api` Python package (api.v1 / api.public.v1).
"""
import os
import sys
from pathlib import Path

BACKEND_ROOT = str(Path(__file__).resolve().parent)
if BACKEND_ROOT not in sys.path:
    sys.path.insert(0, BACKEND_ROOT)

os.environ.setdefault("DISABLE_BACKGROUND_SCHEDULER", "true")

from main import app  # noqa: E402, F401
