from fastapi import APIRouter
from pydantic import BaseModel
from typing import List, Literal
from datetime import datetime


router = APIRouter(prefix="/activity", tags=["activity"])


class ActivityItem(BaseModel):
    id: str
    title: str
    detail: str
    event_type: Literal["report", "visual", "sales", "approval", "rejection"]
    timestamp: float


_ACTIVITY_FEED: List[ActivityItem] = []


@router.get("/")
def list_activity() -> List[ActivityItem]:
    # Return newest first, limit to 50
    return list(reversed(_ACTIVITY_FEED[-50:]))


class NewActivity(BaseModel):
    title: str
    detail: str
    event_type: Literal["report", "visual", "sales", "approval", "rejection"]


@router.post("/")
def create_activity(body: NewActivity) -> ActivityItem:
    item = ActivityItem(
        id=str(int(datetime.utcnow().timestamp() * 1000)),
        title=body.title,
        detail=body.detail,
        event_type=body.event_type,
        timestamp=datetime.utcnow().timestamp(),
    )
    _ACTIVITY_FEED.append(item)
    return item






