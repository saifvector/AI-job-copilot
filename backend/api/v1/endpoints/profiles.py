import uuid
from typing import Any, Dict
from fastapi import APIRouter, Depends, status
from core.dependencies import get_authenticated_claims, get_profile_service
from core.exceptions import ForbiddenException
from schemas.common import ApiResponse
from schemas.profile import ProfileCreate, ProfileRead, ProfileUpdate
from services.profile_service import ProfileService

router = APIRouter()


def _assert_profile_owner(target_user_id: uuid.UUID, claims: Dict[str, Any]) -> None:
    actor_id = uuid.UUID(claims["sub"])
    if claims.get("role") != "admin" and actor_id != target_user_id:
        raise ForbiddenException("You do not have permission to access another user's profile.")


@router.get(
    "/{user_id}",
    response_model=ApiResponse[ProfileRead],
    summary="Get Candidate Profile",
    description="Retrieve job preferences and profile data for the authenticated user.",
)
async def get_profile(
    user_id: uuid.UUID,
    claims: Dict[str, Any] = Depends(get_authenticated_claims),
    profile_service: ProfileService = Depends(get_profile_service),
) -> Any:
    _assert_profile_owner(user_id, claims)
    profile = await profile_service.get_by_user_id(user_id)
    return ApiResponse(
        data=ProfileRead.model_validate(profile),
        message="Profile retrieved successfully",
    )


@router.post(
    "",
    response_model=ApiResponse[ProfileRead],
    status_code=status.HTTP_201_CREATED,
    summary="Create Candidate Profile",
    description="Initialize a candidate profile owned strictly by the authenticated user.",
)
async def create_profile(
    profile_in: ProfileCreate,
    claims: Dict[str, Any] = Depends(get_authenticated_claims),
    profile_service: ProfileService = Depends(get_profile_service),
) -> Any:
    actor_id = uuid.UUID(claims["sub"])
    if claims.get("role") != "admin" and profile_in.user_id != actor_id:
        raise ForbiddenException("Cannot create a profile for another user.")
    safe_payload = profile_in.model_copy(update={"user_id": profile_in.user_id if claims.get("role") == "admin" else actor_id})
    created = await profile_service.create_profile(safe_payload)
    return ApiResponse(
        data=ProfileRead.model_validate(created),
        message="Profile created successfully",
    )


@router.put(
    "/{user_id}",
    response_model=ApiResponse[ProfileRead],
    summary="Upsert Profile",
    description="Update or initialize candidate job search preferences for the authenticated user.",
)
async def upsert_profile(
    user_id: uuid.UUID,
    profile_in: ProfileUpdate,
    claims: Dict[str, Any] = Depends(get_authenticated_claims),
    profile_service: ProfileService = Depends(get_profile_service),
) -> Any:
    _assert_profile_owner(user_id, claims)
    updated = await profile_service.upsert_profile(user_id, profile_in)
    return ApiResponse(
        data=ProfileRead.model_validate(updated),
        message="Profile saved successfully",
    )
