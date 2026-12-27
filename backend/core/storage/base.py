from abc import ABC, abstractmethod
from typing import Optional


class StorageProvider(ABC):
    """Abstract file storage interface for candidate documents and artifacts."""

    @abstractmethod
    async def save_file(self, content: bytes, relative_path: str) -> str:
        """Persist bytes at relative_path and return the stored relative path."""

    @abstractmethod
    async def get_file(self, relative_path: str) -> bytes:
        """Retrieve file bytes for relative_path."""

    @abstractmethod
    async def delete_file(self, relative_path: str) -> bool:
        """Delete the file at relative_path; return True if deleted."""

    @abstractmethod
    async def file_exists(self, relative_path: str) -> bool:
        """Return True if a file exists at relative_path."""

    def get_local_path(self, relative_path: str) -> Optional[str]:
        """Return resolved filesystem path for local providers, or None."""
        return None
