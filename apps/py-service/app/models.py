from pydantic import BaseModel, Field
from typing import List, Optional

class QuoteItem(BaseModel):
    variantId: str
    priceCents: int = Field(ge=0)
    quantity: int = Field(gt=0)

class QuoteRequest(BaseModel):
    items: List[QuoteItem]
    discountPercent: float = Field(default=0, ge=0, le=100)

class QuoteResponse(BaseModel):
    subtotalCents: int
    discountCents: int
    totalCents: int

class RecommendationItem(BaseModel):
    variantId: str
    score: float
    reason: str

class RecommendationResponse(BaseModel):
    items: List[RecommendationItem]
    reason: Optional[str] = None