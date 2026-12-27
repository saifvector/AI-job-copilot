import uuid
from typing import Any, Dict, List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from agents.base import BaseAgent
from services.recruiter_service import RecruiterService


class RecruiterAgent(BaseAgent):
    """
    Specialized agent querying persisted recruiter contacts from the database
    and drafting outreach templates strictly from available context.
    """

    @property
    def agent_name(self) -> str:
        return "RecruiterAgent"

    @property
    def description(self) -> str:
        return "Queries tracked recruiters and hiring managers and drafts context-grounded outreach."

    @property
    def capabilities(self) -> List[str]:
        return [
            "recruiter_analysis",
            "contact_tracking",
            "referral_tracking",
            "outreach_generation",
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
        discovered = context.get("discovered_jobs", [])
        company = payload.get("company") or (discovered[0].get("company") if discovered else None)
        target_role = (
            payload.get("target_role")
            or context.get("candidate_target_role")
            or None
        )
        candidate_skills: List[str] = list(context.get("resume_skills") or [])

        recruiter_contacts: List[Dict[str, Any]] = []
        if session and user_id:
            rec_svc = RecruiterService(session)
            db_contacts = await rec_svc.get_recruiters(user_id=user_id, company=company)
            if db_contacts:
                recruiter_contacts = [
                    {
                        "id": str(c.id),
                        "name": c.name,
                        "title": getattr(c, "title", None) or getattr(c, "role", None),
                        "company": c.company or company,
                        "email": c.email,
                        "linkedin": c.linkedin_url,
                        "relevance": "Tracked Network Contact",
                    }
                    for c in db_contacts[:10]
                ]

        outreach_templates: Dict[str, str] = {}
        if recruiter_contacts and company and target_role:
            first_name = recruiter_contacts[0]["name"].split()[0]
            skills_phrase = ", ".join(candidate_skills[:3]) if candidate_skills else "relevant engineering"
            outreach_templates = {
                "linkedin_connection": (
                    f"Hi {first_name}, I'm exploring {target_role} opportunities at {company} "
                    f"with experience in {skills_phrase}. Would appreciate connecting."
                ),
                "cold_email_pitch": (
                    f"Subject: {target_role} inquiry — {company}\n\n"
                    f"Hi {first_name},\n\n"
                    f"I'm reaching out regarding {target_role} opportunities at {company}. "
                    f"My background includes {skills_phrase}. Happy to share my resume if relevant.\n\n"
                    f"Best regards,"
                ),
            }

        summary = (
            f"Found {len(recruiter_contacts)} tracked recruiter contact(s)."
            if recruiter_contacts
            else "No tracked recruiter contacts found in the database."
        )

        result = {
            "company": company,
            "target_role": target_role,
            "identified_contacts": recruiter_contacts,
            "outreach_templates": outreach_templates,
            "referral_pathways": (
                ["Add verified recruiter or employee contacts in Recruiter CRM to draft outreach."]
                if not recruiter_contacts
                else [f"Follow up directly with tracked contacts at {company or 'your target companies'}."]
            ),
            "summary": summary,
            "data_source": "database",
        }

        context["recruiter_leads"] = recruiter_contacts
        context["outreach_templates"] = outreach_templates
        return result
