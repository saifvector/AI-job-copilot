import os
from pathlib import Path
from typing import Optional

from core.exceptions import BadRequestException, NotFoundException
from core.storage.base import StorageProvider


class LocalStorageProvider(StorageProvider):
    """Local filesystem storage provider with strict path traversal protection."""

    def __init__(self, base_dir: Optional[str] = None) -> None:
        if os.getenv("VERCEL") or os.getenv("AWS_LAMBDA_FUNCTION_NAME"):
            default_dir = Path("/tmp/job_copilot_uploads")
        else:
            default_dir = Path(__file__).resolve().parent.parent.parent / "uploads"
        self.base_dir = Path(base_dir).resolve() if base_dir else default_dir.resolve()
        self.base_dir.mkdir(parents=True, exist_ok=True)

    def _resolve_safe_path(self, relative_path: str) -> Path:
        if not relative_path or "\x00" in relative_path:
            raise BadRequestException("Invalid storage path.")

        normalized = relative_path.replace("\\", "/").lstrip("/")
        parts = [p for p in normalized.split("/") if p]
        if ".." in parts:
            raise BadRequestException("Invalid path: directory traversal is not allowed.")

        target = (self.base_dir / Path(*parts)).resolve()
        try:
            target.relative_to(self.base_dir)
        except ValueError as exc:
            raise BadRequestException("Invalid path: directory traversal is not allowed.") from exc

        return target

    async def save_file(self, content: bytes, relative_path: str) -> str:
        target = self._resolve_safe_path(relative_path)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(content)
        return relative_path.replace("\\", "/")

    async def get_file(self, relative_path: str) -> bytes:
        target = self._resolve_safe_path(relative_path)
        if not target.is_file():
            raise NotFoundException(resource="File", identifier=relative_path)
        return target.read_bytes()

    async def delete_file(self, relative_path: str) -> bool:
        target = self._resolve_safe_path(relative_path)
        if not target.is_file():
            return False
        os.remove(target)
        return True

    async def file_exists(self, relative_path: str) -> bool:
        target = self._resolve_safe_path(relative_path)
        return target.is_file()

    def get_local_path(self, relative_path: str) -> Optional[str]:
        return str(self._resolve_safe_path(relative_path))
