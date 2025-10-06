from fastapi import FastAPI
from fastapi.responses import RedirectResponse
from fastapi.middleware.cors import CORSMiddleware
from .routers.agents import router as agents_router
from .routers.activity import router as activity_router
import os
from pathlib import Path
from dotenv import load_dotenv


load_dotenv()

# Ensure working directory is project root so agents can access CSVs/images
def _find_project_root() -> Path:
    marker_files = [
        "ad_campaign_metrics.csv",
        "sales_camp_data.csv",
        "AD_Campagin_A.png",
    ]
    current = Path(__file__).resolve()
    for parent in [current.parent, *current.parents]:
        # look for marker files directly under this parent
        if all([(parent.parent / m).exists() for m in marker_files]):
            return parent.parent
        if all([(parent / m).exists() for m in marker_files]):
            return parent
    # fallback to two levels up (repo root expected at C:\react_retail)
    return Path(__file__).resolve().parents[2]

try:
    os.chdir(_find_project_root())
except Exception:
    pass

app = FastAPI(title="Retail Campaign API", version="1.0.0", docs_url="/docs", openapi_url="/openapi.json")

# CORS for local dev (React on 5173/3000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.get("/")
def root():
    # Redirect root to Swagger UI for convenience
    return RedirectResponse(url="/docs")


app.include_router(agents_router, prefix="/api")
app.include_router(activity_router, prefix="/api")


