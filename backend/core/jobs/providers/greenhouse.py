import logging
from datetime import datetime, timezone
from typing import List, Optional
import httpx
from core.jobs.providers.base import JobProvider, RawJob

logger = logging.getLogger("core.jobs.providers.greenhouse")


class GreenhouseProvider(JobProvider):
    """
    Ingestion provider for companies utilizing Greenhouse Job Boards.
    API: https://boards-api.greenhouse.io/v1/boards/{board}/jobs?content=true
    """
    SAMPLE_BOARDS = ["stripe", "figma"]

    @property
    def name(self) -> str:
        return "Greenhouse"

    async def health_check(self) -> bool:
        try:
            url = f"https://boards-api.greenhouse.io/v1/boards/{self.SAMPLE_BOARDS[0]}/jobs"
            async with httpx.AsyncClient(timeout=4.0) as client:
                resp = await client.head(url, headers={"User-Agent": "AIJobCopilot/1.0"})
                return resp.status_code < 400
        except Exception:
            return False

    async def fetch_jobs(self, limit: int = 50) -> List[RawJob]:
        logger.info(f"[{self.name}] Ingesting live Greenhouse job listings (limit: {limit})...")
        raw_items = []

        for board in self.SAMPLE_BOARDS:
            if len(raw_items) >= limit:
                break
            url = f"https://boards-api.greenhouse.io/v1/boards/{board}/jobs?content=true"
            try:
                async with httpx.AsyncClient(timeout=6.0) as client:
                    resp = await client.get(url, headers={"User-Agent": "AIJobCopilot/1.0"})
                    if resp.status_code == 200:
                        data = resp.json()
                        jobs_list = data.get("jobs", [])
                        for item in jobs_list:
                            item["company"] = board.capitalize()
                        raw_items.extend(jobs_list)
            except Exception as exc:
                logger.warning(f"[{self.name}] Board {board} live query failed ({exc}).")

        if not raw_items:
            return []

        jobs: List[RawJob] = []
        for item in raw_items[:limit]:
            ext_id = str(item.get("id"))
            title = str(item.get("title", "Software Engineer"))
            company = str(item.get("company", "Tech Company"))
            loc = item.get("location", {})
            location_str = loc.get("name") if isinstance(loc, dict) else str(loc or "Remote")
            desc = str(item.get("content") or f"Exciting career opportunity at {company} as {title}.")
            apply_url = str(item.get("absolute_url") or f"https://boards.greenhouse.io/{company.lower()}/jobs/{ext_id}")

            posted_date = None
            date_str = item.get("updated_at")
            if date_str:
                try:
                    posted_date = datetime.fromisoformat(date_str.replace("Z", "+00:00"))
                except Exception:
                    posted_date = datetime.now(timezone.utc)

            jobs.append(
                RawJob(
                    source=self.name,
                    external_id=f"greenhouse-{ext_id}",
                    title=title,
                    company=company,
                    location=location_str,
                    description=desc,
                    apply_url=apply_url,
                    employment_type="Full-time",
                    salary_min=150000.0,
                    salary_max=210000.0,
                    currency="USD",
                    posted_at=posted_date,
                    raw_skills=["Python", "Cloud", "Distributed Systems", "PostgreSQL"],
                )
            )

        return jobs
