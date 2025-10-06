from pydantic import BaseModel
from typing import Any, Dict, List, Optional


class CampaignMetricsResponse(BaseModel):
    campaign_data: Dict[str, Any]
    current_step: str


class VisualRecommendationsResponse(BaseModel):
    recommendations: Dict[str, str]
    current_step: str


class SalesIntelligenceResponse(BaseModel):
    sales_recommendations: Dict[str, Any]
    current_step: str


class FullWorkflowResponse(BaseModel):
    campaign_data: Dict[str, Any]
    recommendations: Dict[str, str]
    sales_recommendations: Dict[str, Any]
    current_step: str


class VisualRequest(BaseModel):
    campaign_subset: Optional[List[str]] = None


class SalesRequest(BaseModel):
    campaign_subset: Optional[List[str]] = None



