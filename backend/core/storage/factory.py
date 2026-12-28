import os
from functools import lru_cache

from core.storage.base import StorageProvider
from core.storage.local import LocalStorageProvider


@lru_cache()
def get_storage_provider() -> StorageProvider:
    """
    Return the configured singleton storage provider.
    Uses Vercel Blob when BLOB_READ_WRITE_TOKEN is configured, otherwise local filesystem
    (which automatically uses /tmp on Vercel serverless).
    """
    from core.config import settings
    blob_token = (os.getenv("BLOB_READ_WRITE_TOKEN") or settings.BLOB_READ_WRITE_TOKEN or "").strip()
    if blob_token:
        from core.storage.vercel_blob import VercelBlobStorageProvider
        return VercelBlobStorageProvider(token=blob_token)

    base_dir = os.getenv("LOCAL_STORAGE_DIR") or None
    return LocalStorageProvider(base_dir=base_dir)
