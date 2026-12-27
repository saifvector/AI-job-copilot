import uuid
from typing import Any, Dict, List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from agents.base import BaseAgent


class MatchingAgent(BaseAgent):
    """
    Specialized agent performing multidimensional matching strictly on provided
    or upstream-persisted candidate skills and job records.
    """

    @property
    def agent_name(self) -> str:
        return "MatchingAgent"

    @property
    def description(self) -> str:
        return "Performs multidimensional skill and experience matching between persisted candidate profile and real job requirements."

    @property
    def capabilities(self) -> List[str]:
        return [
            "skill_matching",
            "experience_matching",
            "recommendation_generation",
            "gap_analysis",
        ]

    @property
    def default_model(self) -> str:
        return "gemini-2.5-pro"

    async def _execute_internal(
        self,
        payload: Dict[str, Any],
        context: Dict[str, Any],
        user_id: Optional[uuid.UUID],
        session: Optional[AsyncSession],
        model_used: str,
    ) -> Dict[str, Any]:
        candidate_skills: List[str] = list(
            payload.get("skills") or context.get("resume_skills") or []
        )
        candidate_skills_set = {s.strip().lower() for s in candidate_skills if isinstance(s, str) and s.strip()}
        raw_exp = payload.get("years_experience") if payload.get("years_experience") is not None else context.get("years_experience")
        candidate_exp_years: Optional[float] = float(raw_exp) if raw_exp is not None else None

        target_jobs = list(payload.get("jobs") or context.get("discovered_jobs") or [])
        if not target_jobs and payload.get("job_description"):
            target_jobs = [{
                "id": payload.get("job_id"),
                "title": payload.get("target_role"),
                "company": payload.get("company"),
                "description": payload.get("job_description"),
                "skills": list(payload.get("required_skills") or []),
            }]

        if not target_jobs:
            result = {
                "candidate_skills": candidate_skills,
                "total_evaluated": 0,
                "matches": [],
                "top_match": None,
                "recommendations": [
                    "No job listings were provided or discovered. Sync jobs or run JobDiscoveryAgent first."
                ],
                "summary": "No job listings available to evaluate.",
            }
            context["matches"] = []
            context["top_match_id"] = None
            context["best_fit_score"] = None
            return result

        match_results = []
        for job in target_jobs:
            req_skills = [s for s in (job.get("skills") or []) if isinstance(s, str) and s.strip()]
            raw_req_years = job.get("required_years")
            req_years = float(raw_req_years) if raw_req_years is not None else None

            matched_skills = [s for s in req_skills if s.lower() in candidate_skills_set]
            missing_skills = [s for s in req_skills if s.lower() not in candidate_skills_set]

            skill_score = (len(matched_skills) / len(req_skills) * 100.0) if req_skills else None
            exp_score = (
                min(100.0, (candidate_exp_years / req_years * 100.0))
                if (candidate_exp_years is not None and req_years is not None and req_years > 0)
                else None
            )

            if skill_score is not None and exp_score is not None:
                overall_score = round(0.65 * skill_score + 0.35 * exp_score, 1)
            elif skill_score is not None:
                overall_score = round(skill_score, 1)
            elif exp_score is not None:
                overall_score = round(exp_score, 1)
            else:
                overall_score = None

            rationale = (
                f"Matched {len(matched_skills)} of {len(req_skills)} listed skills."
                if req_skills
                else "Insufficient structured skill tags to compute exact overlap."
            )

            match_results.append({
                "job_id": job.get("id"),
                "title": job.get("title"),
                "company": job.get("company"),
                "overall_score": overall_score,
                "skill_match_score": round(skill_score, 1) if skill_score is not None else None,
                "experience_match_score": round(exp_score, 1) if exp_score is not None else None,
                "matched_skills": matched_skills,
                "missing_skills": missing_skills,
                "rationale": rationale,
            })

        match_results.sort(
            key=lambda m: m["overall_score"] if m["overall_score"] is not None else -1.0,
            reverse=True,
        )
        top_match = match_results[0] if match_results else None

        recommendations = (
            [f"Review '{top_match['title']}' at {top_match['company']}."]
            if top_match and top_match.get("title")
            else ["Add skills to your profile and sync jobs to compute scored matches."]
        )

        result = {
            "candidate_skills": candidate_skills,
            "total_evaluated": len(match_results),
            "matches": match_results,
            "top_match": top_match,
            "recommendations": recommendations,
            "summary": f"Evaluated {len(match_results)} real job records.",
        }

        context["matches"] = match_results
        context["top_match_id"] = top_match["job_id"] if top_match else None
        context["best_fit_score"] = top_match["overall_score"] if top_match else None
        return result
