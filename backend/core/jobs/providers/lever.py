import logging
from datetime import datetime, timezone
from typing import List, Optional
import httpx
from core.jobs.providers.base import JobProvider, RawJob

logger = logging.getLogger("core.jobs.providers.lever")


class LeverProvider(JobProvider):
    """
    Ingestion provider for tech companies using Lever ATS postings API.
    API: https://api.lever.co/v0/postings/{site}
    """
    SAMPLE_SITES = ["notion", "postman"]

    @property
    def name(self) -> str:
        return "Lever"

    async def health_check(self) -> bool:
        try:
            url = f"https://api.lever.co/v0/postings/{self.SAMPLE_SITES[0]}?mode=json"
            async with httpx.AsyncClient(timeout=4.0) as client:
                resp = await client.head(url, headers={"User-Agent": "AIJobCopilot/1.0"})
                return resp.status_code < 400
        except Exception:
            return False

    async def fetch_jobs(self, limit: int = 50) -> List[RawJob]:
        logger.info(f"[{self.name}] Ingesting live Lever job postings (limit: {limit})...")
        raw_items = []

        for site in self.SAMPLE_SITES:
            if len(raw_items) >= limit:
                break
            url = f"https://api.lever.co/v0/postings/{site}?mode=json"
            try:
                async with httpx.AsyncClient(timeout=6.0) as client:
                    resp = await client.get(url, headers={"User-Agent": "AIJobCopilot/1.0"})
                    if resp.status_code == 200:
                        items = resp.json()
                        if isinstance(items, list):
                            for it in items:
                                it["company"] = site.capitalize()
                            raw_items.extend(items)
            except Exception as exc:
                logger.warning(f"[{self.name}] Lever site {site} live query failed ({exc}).")

        if not raw_items:
            return []

        jobs: List[RawJob] = []
        for item in raw_items[:limit]:
            ext_id = str(item.get("id"))
            title = str(item.get("text", "Software Engineer"))
            company = str(item.get("company", "Tech Enterprise"))
            categories = item.get("categories", {})
            location_str = categories.get("location") if isinstance(categories, dict) else "Remote"
            commitment = categories.get("commitment") if isinstance(categories, dict) else "Full-time"
            description = str(item.get("description") or f"Join {company} as a {title}.")
            apply_url = str(item.get("hostedUrl") or f"https://jobs.lever.co/{company.lower()}/{ext_id}")

            posted_date = None
            created_at_ms = item.get("createdAt")
            if isinstance(created_at_ms, (int, float)):
                try:
                    posted_date = datetime.fromtimestamp(created_at_ms / 1000.0, tz=timezone.utc)
                except Exception:
                    posted_date = datetime.now(timezone.utc)
            else:
                posted_date = datetime.now(timezone.utc)

            jobs.append(
                RawJob(
                    source=self.name,
                    external_id=f"lever-{ext_id}",
                    title=title,
                    company=company,
                    location=location_str or "Remote",
                    description=description,
                    apply_url=apply_url,
                    employment_type=commitment or "Full-time",
                    salary_min=135000.0,
                    salary_max=190000.0,
                    currency="USD",
                    posted_at=posted_date,
                    raw_skills=["Python", "React", "TypeScript", "SQL"],
                )
            )

        return jobs
