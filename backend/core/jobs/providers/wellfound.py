import logging
from typing import List
from core.jobs.providers.base import JobProvider, RawJob

logger = logging.getLogger("core.jobs.providers.wellfound")


class WellfoundProvider(JobProvider):
    """
    Placeholder provider for Wellfound. No public unauthenticated JSON feed is
    configured; returns an empty list rather than hardcoded fake listings.
    """

    @property
    def name(self) -> str:
        return "Wellfound"

    async def health_check(self) -> bool:
        return False

    async def fetch_jobs(self, limit: int = 50) -> List[RawJob]:
        logger.info(f"[{self.name}] No live Wellfound API credentials configured; returning 0 jobs.")
        return []
