from fastapi import FastAPI, HTTPException, Query
from .models import QuoteRequest, QuoteResponse, RecommendationResponse
from .pricing import price_quote, normalize_feed
from .recommendations import recommend

app = FastAPI(title="MarketSphere Pricing & Recommendations", version="1.0.0")

@app.get("/health")
def health():
    return {"ok": True}

@app.post("/pricing/quote", response_model=QuoteResponse)
def quote(req: QuoteRequest):
    if not req.items:
        raise HTTPException(status_code=400, detail="items required")
    return price_quote(req)

@app.post("/pricing/normalize-feed")
def normalize(rows: list[dict]):
    try:
        return {"normalized": normalize_feed(rows)}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/recommendations", response_model=RecommendationResponse)
def recs(user_id: str = Query(...), limit: int = Query(6, ge=1, le=20)):
    return recommend(user_id, limit)