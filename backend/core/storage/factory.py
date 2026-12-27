import os
from functools import lru_cache

from core.storage.base import StorageProvider
from core.storage.local import LocalStorageProvider


@lru_cache()
def get_storage_provider() -> StorageProvider:
    """Return the configured singleton storage provider."""
    base_dir = os.getenv("LOCAL_STORAGE_DIR") or None
    return LocalStorageProvider(base_dir=base_dir)
