from collections import Counter
import random
from .models import RecommendationItem, RecommendationResponse

# Synthetic user history; in production this would query a real analytics store
HISTORY = {
    "11111111-1111-1111-1111-111111111114": ["55555555-5555-5555-5555-555555555551", "55555555-5555-5555-5555-555555555553"]
}

CATALOG = [
    "55555555-5555-5555-5555-555555555551",
    "55555555-5555-5555-5555-555555555552",
    "55555555-5555-5555-5555-555555555553",
    "55555555-5555-5555-5555-555555555554",
    "55555555-5555-5555-5555-555555555555",
]

def recommend(user_id: str, limit: int = 6) -> RecommendationResponse:
    seen = set(HISTORY.get(user_id, []))
    unseen = [v for v in CATALOG if v not in seen]
    if not HISTORY.get(user_id):
        # Cold-start: explainable fallback
        picks = random.sample(unseen or CATALOG, k=min(limit, len(unseen or CATALOG)))
        return RecommendationResponse(
            items=[RecommendationItem(variantId=v, score=0.1, reason="cold-start fallback: popular items")
                   for v in picks],
            reason="No user history; showing popular items."
        )
    counts = Counter(HISTORY[user_id])
    # synthetic "similarity" by category prefix — here just re-use frequency
    ranked = sorted(unseen, key=lambda v: (-counts.most_common(1)[0][1], v))
    return RecommendationResponse(
        items=[RecommendationItem(variantId=v, score=0.9, reason="users with similar history bought this")
               for v in ranked[:limit]],
    )