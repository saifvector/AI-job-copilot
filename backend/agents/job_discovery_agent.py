import uuid
from typing import Any, Dict, List, Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from agents.base import BaseAgent
from models.job import JobModel


class JobDiscoveryAgent(BaseAgent):
    """
    Specialized agent responsible for searching and ranking persisted job listings.
    Returns only real records from the database — never fabricated listings.
    """

    @property
    def agent_name(self) -> str:
        return "JobDiscoveryAgent"

    @property
    def description(self) -> str:
        return "Searches and ranks persisted job opportunities against candidate skills and target roles."

    @property
    def capabilities(self) -> List[str]:
        return [
            "job_aggregation",
            "job_search",
            "job_ranking",
            "job_recommendations",
        ]

    @property
    def default_model(self) -> str:
        return "gemini-2.5-flash"

    async def _execute_internal(
        self,
        payload: Dict[str, Any],
        context: Dict[str, Any],
        user_id: Optional[uuid.UUID],
        session: Optional[AsyncSession],
        model_used: str,
    ) -> Dict[str, Any]:
        query = (
            payload.get("query")
            or payload.get("keywords")
            or context.get("candidate_target_role")
            or context.get("target_role")
            or ""
        ).strip()
        location = payload.get("location") or ""
        remote_only = bool(payload.get("remote_only", False))
        limit = int(payload.get("limit", 10))
        skills = payload.get("skills") or context.get("resume_skills") or []

        discovered_jobs: List[Dict[str, Any]] = []

        if session:
            stmt = select(JobModel).limit(max(limit * 4, 50))
            res = await session.execute(stmt)
            db_jobs = res.scalars().all()
            for job in db_jobs:
                text_blob = f"{job.title} {job.description or ''} {job.company or ''} {job.location or ''}".lower()
                if query and query.lower() not in text_blob:
                    continue
                if location and location.lower() not in (job.location or "").lower():
                    continue
                if remote_only and "remote" not in (job.location or "").lower():
                    continue

                matched_count = sum(1 for s in skills if s.lower() in text_blob)
                if skills:
                    relevance_score = round((matched_count / len(skills)) * 100.0, 1)
                else:
                    relevance_score = None

                discovered_jobs.append({
                    "id": str(job.id),
                    "title": job.title,
                    "company": job.company,
                    "location": job.location,
                    "salary_min": job.salary_min,
                    "salary_max": job.salary_max,
                    "relevance_score": relevance_score,
                    "url": getattr(job, "apply_url", None) or getattr(job, "url", None),
                })

        discovered_jobs.sort(
            key=lambda x: x["relevance_score"] if x["relevance_score"] is not None else -1.0,
            reverse=True,
        )
        ranked_jobs = discovered_jobs[:limit]

        if ranked_jobs:
            top = ranked_jobs[0]
            recommendations = [
                f"Review '{top['title']}' at {top['company']} from your indexed job listings."
            ]
            summary = f"Ranked {len(ranked_jobs)} persisted job listings."
        else:
            recommendations = [
                "No persisted job listings matched this query. Sync live job sources from Job Discovery first."
            ]
            summary = "No persisted job listings found."

        result = {
            "query": query or None,
            "location": location or None,
            "remote_only": remote_only,
            "total_found": len(ranked_jobs),
            "jobs": ranked_jobs,
            "recommendations": recommendations,
            "summary": summary,
            "data_source": "database",
        }

        context["discovered_jobs"] = ranked_jobs
        context["recommended_job_ids"] = [j["id"] for j in ranked_jobs]
        return result
