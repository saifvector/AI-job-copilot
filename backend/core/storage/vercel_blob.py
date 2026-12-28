"""
Persistent Vercel Blob storage provider for serverless deployments.
Activated automatically when BLOB_READ_WRITE_TOKEN is configured.
Uses httpx directly against the official Vercel Blob REST API (no extra SDK required).
"""
import mimetypes
from typing import Optional
import httpx

from core.config import settings
from core.exceptions import BadRequestException, ExternalProviderException, NotFoundException
from core.storage.base import StorageProvider

BLOB_API_BASE = "https://blob.vercel-storage.com"
BLOB_API_VERSION = "7"


class VercelBlobStorageProvider(StorageProvider):
    """Stores private/public candidate documents in Vercel Blob."""

    def __init__(self, token: Optional[str] = None, access_mode: Optional[str] = None) -> None:
        self.token = (token or settings.BLOB_READ_WRITE_TOKEN or "").strip()
        if not self.token:
            raise ValueError("BLOB_READ_WRITE_TOKEN is required for VercelBlobStorageProvider.")
        self.access_mode = access_mode or settings.BLOB_ACCESS_MODE

    def _headers(self, extra: Optional[dict] = None) -> dict:
        headers = {
            "Authorization": f"Bearer {self.token}",
            "x-api-version": BLOB_API_VERSION,
        }
        if extra:
            headers.update(extra)
        return headers

    def _sanitize_key(self, relative_path: str) -> str:
        if not relative_path or "\x00" in relative_path:
            raise BadRequestException("Invalid storage path.")
        normalized = relative_path.replace("\\", "/").lstrip("/")
        if ".." in normalized.split("/"):
            raise BadRequestException("Invalid path: directory traversal is not allowed.")
        return normalized

    async def save_file(self, content: bytes, relative_path: str) -> str:
        key = self._sanitize_key(relative_path)
        mime_type, _ = mimetypes.guess_type(key)
        headers = self._headers({
            "Content-Type": mime_type or "application/octet-stream",
            "x-content-type": mime_type or "application/octet-stream",
            "x-add-random-suffix": "0",
            "x-access": self.access_mode,
        })
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.put(f"{BLOB_API_BASE}/{key}", content=content, headers=headers)
        if resp.status_code >= 400:
            raise ExternalProviderException(
                "VercelBlob",
                f"Failed to upload file (HTTP {resp.status_code}).",
            )
        data = resp.json()
        return str(data.get("url") or key)

    async def get_file(self, relative_path: str) -> bytes:
        url = relative_path if relative_path.startswith("https://") else f"{BLOB_API_BASE}/{self._sanitize_key(relative_path)}"
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.get(url, headers=self._headers())
        if resp.status_code == 404:
            raise NotFoundException(resource="File", identifier="blob")
        if resp.status_code >= 400:
            raise ExternalProviderException(
                "VercelBlob",
                f"Failed to download file (HTTP {resp.status_code}).",
            )
        return resp.content

    async def delete_file(self, relative_path: str) -> bool:
        target_url = relative_path if relative_path.startswith("https://") else f"{BLOB_API_BASE}/{self._sanitize_key(relative_path)}"
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(
                f"{BLOB_API_BASE}/delete",
                json={"urls": [target_url]},
                headers=self._headers({"Content-Type": "application/json"}),
            )
        return resp.status_code < 400

    async def file_exists(self, relative_path: str) -> bool:
        target_url = relative_path if relative_path.startswith("https://") else f"{BLOB_API_BASE}/{self._sanitize_key(relative_path)}"
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.head(target_url, headers=self._headers())
        return resp.status_code == 200

    def get_local_path(self, relative_path: str) -> Optional[str]:
        return None
