from typing import Dict, Any, Optional, List
import os
import sys


# Ensure backend can import project root agent modules
PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)


# Import existing agent logic from repository root
from agent_metrics import calculate_metrics_agent, CampaignState  # type: ignore
from agent_visual import visual_recommendations_agent  # type: ignore
from agent_sales import sales_intelligence_agent  # type: ignore
from workflow import create_campaign_workflow  # type: ignore


def _to_json_safe(value: Any) -> Any:
    try:
        import numpy as np  # type: ignore
    except Exception:  # numpy may not be available at import time
        np = None  # type: ignore

    if np is not None and isinstance(value, (np.integer,)):
        return int(value)
    if np is not None and isinstance(value, (np.floating,)):
        return float(value)
    if isinstance(value, dict):
        return {str(_to_json_safe(k)): _to_json_safe(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_to_json_safe(v) for v in value]
    if isinstance(value, tuple):
        return [_to_json_safe(v) for v in value]
    return value

def compute_metrics() -> Dict[str, Any]:
    state: CampaignState = {
        "campaign_data": {},
        "recommendations": {},
        "sales_recommendations": {},
        "current_step": "start",
    }
    result = calculate_metrics_agent(state)
    # Guard: ensure dict structure
    if not isinstance(result, dict) or "campaign_data" not in result:
        return {"campaign_data": {}, "current_step": "metrics_failed"}
    return _to_json_safe(result)  # ensure JSON-safe types


def generate_visuals(campaign_subset: Optional[List[str]] = None) -> Dict[str, Any]:
    base_state = compute_metrics()
    if campaign_subset:
        filtered = {k: v for k, v in base_state["campaign_data"].items() if k in campaign_subset}
    else:
        filtered = base_state["campaign_data"]

    state: CampaignState = {
        "campaign_data": filtered,
        "recommendations": {},
        "sales_recommendations": {},
        "current_step": "metrics_calculated",
    }
    result = visual_recommendations_agent(state)
    return _to_json_safe(result)


def generate_sales_intel(campaign_subset: Optional[List[str]] = None) -> Dict[str, Any]:
    base_state = compute_metrics()
    if campaign_subset:
        filtered = {k: v for k, v in base_state["campaign_data"].items() if k in campaign_subset}
    else:
        filtered = base_state["campaign_data"]

    state: CampaignState = {
        "campaign_data": filtered,
        "recommendations": {},
        "sales_recommendations": {},
        "current_step": "metrics_calculated",
    }
    result = sales_intelligence_agent(state)
    return _to_json_safe(result)


def run_full_workflow() -> Dict[str, Any]:
    app = create_campaign_workflow()
    state: CampaignState = {
        "campaign_data": {},
        "recommendations": {},
        "sales_recommendations": {},
        "current_step": "start",
    }
    final_state = app.invoke(state)
    return _to_json_safe(final_state)


