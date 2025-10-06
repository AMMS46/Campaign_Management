from fastapi import APIRouter
from fastapi.responses import JSONResponse
from fastapi import UploadFile, File, Form, Query, Request
from typing import Optional
from ..models.schemas import (
    CampaignMetricsResponse,
    VisualRecommendationsResponse,
    SalesIntelligenceResponse,
    FullWorkflowResponse,
    VisualRequest,
    SalesRequest,
)
from ..services.agents import (
    compute_metrics,
    generate_visuals,
    generate_sales_intel,
    run_full_workflow,
)
from pathlib import Path
import uuid
import base64


router = APIRouter(prefix="/agents", tags=["agents"])


@router.get("/metrics")
def metrics():
    try:
        state = compute_metrics()
        return {
            "campaign_data": state.get("campaign_data", {}),
            "current_step": state.get("current_step", ""),
        }
    except Exception as e:
        # Return graceful payload so frontend can show a helpful message
        return JSONResponse(content={
            "campaign_data": {},
            "current_step": f"error: {type(e).__name__}: {str(e)}",
        }, status_code=200)


@router.post("/visuals", response_model=VisualRecommendationsResponse)
def visuals(req: VisualRequest):
    state = generate_visuals(campaign_subset=req.campaign_subset)
    return {
        "recommendations": state.get("recommendations", {}),
        "current_step": state.get("current_step", ""),
    }


@router.post("/sales", response_model=SalesIntelligenceResponse)
def sales(req: SalesRequest):
    state = generate_sales_intel(campaign_subset=req.campaign_subset)
    return {
        "sales_recommendations": state.get("sales_recommendations", {}),
        "current_step": state.get("current_step", ""),
    }


@router.get("/workflow", response_model=FullWorkflowResponse)
def workflow():
    state = run_full_workflow()
    return {
        "campaign_data": state.get("campaign_data", {}),
        "recommendations": state.get("recommendations", {}),
        "sales_recommendations": state.get("sales_recommendations", {}),
        "current_step": state.get("current_step", ""),
    }


# Accepts the current creative and AI suggestions, calls the image model,
# and writes the result into frontend/public/generated. Returns both a public URL
# and a data: URL for instant preview on the client.
@router.post("/visuals/generate")
async def generate_updated_creative(
    request: Request,
    campaign_name: str = Form(None),
    suggestions_text: str = Form(None),
    strength: float = Form(0.6),
    source_image: Optional[UploadFile] = File(None),
    source_image_b64: Optional[str] = Form(None),
):
    """Generate an updated creative using Google GenAI image-to-image.

    This endpoint accepts the original creative and the recommendations text,
    and returns a URL to a generated image saved under frontend/public/generated.
    """
    try:
        # Save source image to a temp path
        raw: bytes
        # Support both multipart/form-data and application/json
        aggressive: bool = False
        if campaign_name is None and request.headers.get("content-type",""
            ).startswith("application/json"):
            body = await request.json()
            campaign_name = body.get("campaign_name")
            suggestions_text = body.get("suggestions_text")
            strength = float(body.get("strength", 0.6))
            source_image_b64 = body.get("source_image_b64")
            aggressive = bool(body.get("aggressive", False))

        if not campaign_name or not suggestions_text:
            return JSONResponse(content={"error": "campaign_name and suggestions_text required"}, status_code=400)

        if source_image is not None:
            raw = await source_image.read()
        elif source_image_b64:
            # Accept data URL or raw b64
            b64 = source_image_b64.split(",")[-1]
            raw = base64.b64decode(b64)
        else:
            return JSONResponse(content={"error": "source_image or source_image_b64 required"}, status_code=400)
        tmp_dir = Path("/tmp")
        tmp_dir.mkdir(parents=True, exist_ok=True)
        src_path = tmp_dir / f"src_{uuid.uuid4().hex}.png"
        with open(src_path, "wb") as f:
            f.write(raw)

        # Build prompt from suggestions (explicit, visible edits required)
        safe_suggestions = (suggestions_text or "").strip()
        if len(safe_suggestions) > 4000:
            safe_suggestions = safe_suggestions[:4000] + "..."
        base_prompt = (
            f"You are an expert ad creative designer. Update the given campaign image for {campaign_name}.\n"
            f"Apply these improvements succinctly and tastefully: {safe_suggestions}.\n"
            "Make clear, visible edits that are obviously different from the input:\n"
            "- Correct any headline typos and ensure it reads ‘Premium Fashion Sale - Up to 50% Off’.\n"
            "- Enlarge and emphasize the ‘Up to 50% Off’ discount with high-contrast color (yellow/white on dark).\n"
            "- Reposition/remove banners that obscure products; ensure offer text is unobstructed.\n"
            "- Add a countdown timer or a bold end date near the main offer for urgency.\n"
            "- Adjust the palette for stronger contrast and premium look while keeping brand feel.\n"
            "The output MUST be visually different from the input; do not return the input unchanged."
        )
        if aggressive:
            # Encourage stronger, layout-level changes
            strength = max(strength, 0.9)
            prompt = (
                base_prompt
                + "\nPRIORITY: MAKE UNMISTAKABLE, HIGH-IMPACT CHANGES. Apply ALL of the following unless impossible:" 
                + "\n- Change the overall background to a dark navy or charcoal to increase contrast." 
                + "\n- Add a bold, full-width yellow banner at the top with ‘Up to 50% Off’ in large text." 
                + "\n- Move any obstructive SALE graphics so they do not cover products or the main offer." 
                + "\n- Replace the CTA with ‘Shop Premium Deals’ in a high-contrast button (bright yellow on dark)." 
                + "\n- Place a circular countdown badge in the top-right with a visible date (e.g., ‘Ends Oct 31’)." 
                + "\n- Increase headline size and ensure the corrected copy is clearly readable." 
                + "\nEnsure the result looks clearly different from the input while preserving brand feel."
            )
        else:
            prompt = base_prompt

        # Try Google GenAI image-to-image via python SDK if available
        result_bytes: bytes | None = None
        result_mime: str = "image/png"
        actually_generated: bool = False
        try:
            # Use Google AI SDK with models.generate_content and attach source image
            from google import genai  # type: ignore
            from google.genai import types as gen_types  # type: ignore
            import os as _os
            # Prefer paid key if provided
            _paid = _os.getenv("GOOGLE_API_KEY_PAID")
            if _paid:
                client = genai.Client(api_key=_paid)
            else:
                client = genai.Client()

            # Attempt 1: pass a PIL Image directly in contents (matches your working example)
            try:
                from PIL import Image as _PILImage  # type: ignore
                from io import BytesIO as _BytesIO  # type: ignore
                _pil = _PILImage.open(_BytesIO(raw))
                respA = client.models.generate_content(
                    model="gemini-2.5-flash-image",
                    contents=[prompt, _pil],
                    config=gen_types.GenerateContentConfig(
                        response_modalities=["IMAGE"],
                    ),
                )
                candidates = getattr(respA, "candidates", []) or []
                for cand in candidates:
                    parts = getattr(getattr(cand, "content", None), "parts", []) or []
                    for part in parts:
                        inline = getattr(part, "inline_data", None)
                        if inline and getattr(inline, "mime_type", "").startswith("image/"):
                            _payload = inline.data
                            if isinstance(_payload, (bytes, bytearray)):
                                result_bytes = bytes(_payload)
                            else:
                                b64 = str(_payload).split(",")[-1]
                                result_bytes = base64.b64decode(b64)
                            try:
                                result_mime = inline.mime_type or result_mime
                            except Exception:
                                pass
                            actually_generated = True
                            break
                    if result_bytes:
                        break
            except Exception as e_pil:
                print(f"[visuals.generate] PIL-path failed: {e_pil}")

            # Attempt 2: use Part.from_bytes fallback
            if not result_bytes:
                image_part = gen_types.Part.from_bytes(data=raw, mime_type="image/png")
                respB = client.models.generate_content(
                    model="gemini-2.5-flash-image",
                    contents=[prompt, image_part],
                    config=gen_types.GenerateContentConfig(
                        response_modalities=["IMAGE"],
                    ),
                )
                try:
                    candidates = getattr(respB, "candidates", []) or []
                    for cand in candidates:
                        parts = getattr(getattr(cand, "content", None), "parts", []) or []
                        for part in parts:
                            inline = getattr(part, "inline_data", None)
                            if inline and getattr(inline, "mime_type", "").startswith("image/"):
                                _payload = inline.data
                                if isinstance(_payload, (bytes, bytearray)):
                                    result_bytes = bytes(_payload)
                                else:
                                    b64 = str(_payload).split(",")[-1]
                                    result_bytes = base64.b64decode(b64)
                                try:
                                    result_mime = inline.mime_type or result_mime
                                except Exception:
                                    pass
                                actually_generated = True
                                break
                        if result_bytes:
                            break
                except Exception as parse_err:
                    print(f"[visuals.generate] Part-path parse failed: {parse_err}")
                if not result_bytes:
                    result_bytes = None
        except Exception:
            result_bytes = None

        # Fail fast if the model returned no edited image
        if not result_bytes:
            return JSONResponse(content={
                "error": "no_image_from_model",
                "message": "Model did not return an edited image. Ensure GOOGLE_API_KEY_PAID is set and try Aggressive Changes.",
                "campaign_name": campaign_name,
                "used_prompt": prompt[:800],
            }, status_code=502)

        # Validate/normalize image bytes by re-encoding to PNG when possible
        try:
            from PIL import Image as _PILImage  # type: ignore
            from io import BytesIO as _BytesIO  # type: ignore
            _im = _PILImage.open(_BytesIO(result_bytes))
            _buf = _BytesIO()
            _im.save(_buf, format="PNG")
            result_bytes = _buf.getvalue()
            result_mime = "image/png"
        except Exception:
            # if re-encode fails, keep original bytes/mime
            pass

        # Determine file extension by mime, or detect via PIL
        ext_map = {"image/png": "png", "image/jpeg": "jpg", "image/webp": "webp"}
        ext = ext_map.get(result_mime, "png")
        if not ext or ext == "png":
            # Try detect if mislabeled
            try:
                from PIL import Image as _PILImage  # type: ignore
                from io import BytesIO as _BytesIO  # type: ignore
                fmt = _PILImage.open(_BytesIO(result_bytes)).format  # type: ignore
                if fmt == "JPEG":
                    result_mime = "image/jpeg"; ext = "jpg"
                elif fmt == "WEBP":
                    result_mime = "image/webp"; ext = "webp"
                elif fmt == "PNG":
                    result_mime = "image/png"; ext = "png"
            except Exception:
                pass

        # Save under frontend public path
        out_dir = Path(__file__).resolve().parents[3] / "frontend" / "public" / "generated"
        out_dir.mkdir(parents=True, exist_ok=True)
        out_path = out_dir / f"{campaign_name.replace(' ', '_').lower()}_{uuid.uuid4().hex}.{ext}"
        with open(out_path, "wb") as f:
            f.write(result_bytes)

        public_url = f"/generated/{out_path.name}"
        try:
            b64 = base64.b64encode(result_bytes).decode("utf-8")
            data_url = f"data:{result_mime};base64,{b64}"
        except Exception:
            data_url = None
        # Simple server-side log to confirm creation
        print(f"[visuals.generate] Saved generated creative for {campaign_name} -> {out_path} | generated={actually_generated} | bytes={len(result_bytes)} | mime={result_mime}")
        return {"image_url": public_url, "image_b64": data_url, "generated": actually_generated, "campaign_name": campaign_name, "used_prompt": prompt[:800]}
    except Exception as e:
        return JSONResponse(content={"error": str(e)}, status_code=500)


# By default, serve the original campaign creative. If the client explicitly
# asks for a generated one (prefer_generated), pick the newest valid edit.
@router.get("/visuals/current-image")
def get_current_campaign_image(
    campaign: str = Query(...),
    prefer_generated: bool = Query(False, description="If true, return latest generated image when available"),
):
    """Return the current creative image as base64 for the given campaign name."""
    from pathlib import Path as _Path
    import os as _os
    # Optionally, prefer the newest generated creative if explicitly requested
    if prefer_generated:
        try:
            project_root = _Path(__file__).resolve().parents[3]
            generated_dir = project_root / "frontend" / "public" / "generated"
            if generated_dir.exists():
                prefix = campaign.replace(" ", "_").lower() + "_"
                candidates = sorted(
                    [p for p in generated_dir.glob("*") if p.suffix.lower() in (".png",".jpg",".jpeg",".webp") and p.name.startswith(prefix)],
                    key=lambda p: p.stat().st_mtime,
                    reverse=True,
                )
                if candidates:
                    chosen = None
                    for cand in candidates:
                        try:
                            size = cand.stat().st_size
                            if size < 10_000:
                                continue
                            # Validate decodability via PIL
                            from PIL import Image as _PILImage  # type: ignore
                            from io import BytesIO as _BytesIO  # type: ignore
                            _ = _PILImage.open(_BytesIO(cand.read_bytes()))
                            chosen = cand
                            break
                        except Exception:
                            continue
                    if chosen is not None:
                        data = chosen.read_bytes()
                        suffix = chosen.suffix.lower()
                        mime = "image/png" if suffix==".png" else "image/webp" if suffix==".webp" else "image/jpeg"
                        b64 = base64.b64encode(data).decode("utf-8")
                        return {"image_b64": f"data:{mime};base64,{b64}"}
        except Exception:
            # Fall through to static mapping on any error
            pass

    # Fallback to known static filenames at repo root
    mapping = {
        "Campaign A": "AD_Campagin_A.png",
        "Campaign B": "AD_Campagin_B.png",
        "Campaign C": "AD_Campagin_C.png",
    }
    filename = mapping.get(campaign)
    if not filename:
        return JSONResponse(content={"error": "unknown campaign"}, status_code=404)
    # Resolve repo root robustly: try CWD, then walk up from this file, then env var
    candidates = []
    candidates.append(_Path.cwd() / filename)
    try:
        here = _Path(__file__).resolve()
        for parent in [here.parent, *here.parents]:
            p = parent.parent / filename if (parent.parent / filename).exists() else parent / filename
            candidates.append(p)
    except Exception:
        pass
    env_root = _os.getenv("RETAIL_REPO_ROOT")
    if env_root:
        candidates.append(_Path(env_root) / filename)

    path = None
    for c in candidates:
        if c and c.exists():
            path = c
            break
    if not path:
        return JSONResponse(content={"error": "image_not_found"}, status_code=404)

    # Guard against corrupt/tiny files
    try:
        size = path.stat().st_size
        if size < 10_000:  # <10KB is almost certainly invalid here
            return JSONResponse(content={"error": "image_too_small", "size": size}, status_code=404)
    except Exception:
        pass

    data = path.read_bytes()
    # Determine correct mime from extension or PIL
    suffix = path.suffix.lower()
    mime = "image/png" if suffix==".png" else "image/webp" if suffix==".webp" else "image/jpeg" if suffix in (".jpg",".jpeg") else "image/png"
    try:
        if mime == "image/png":
            # Double-check: if bytes are actually JPEG/WEBP, adjust
            from PIL import Image as _PILImage  # type: ignore
            from io import BytesIO as _BytesIO  # type: ignore
            fmt = _PILImage.open(_BytesIO(data)).format
            if fmt == "JPEG":
                mime = "image/jpeg"
            elif fmt == "WEBP":
                mime = "image/webp"
            elif fmt == "PNG":
                mime = "image/png"
    except Exception:
        pass
    b64 = base64.b64encode(data).decode("utf-8")
    return {"image_b64": f"data:{mime};base64,{b64}"}


