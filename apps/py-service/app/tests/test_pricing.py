from app.pricing import price_quote, normalize_feed
from app.models import QuoteRequest, QuoteItem
import pytest

def test_quote_basic():
    q = price_quote(QuoteRequest(items=[QuoteItem(variantId="a", priceCents=1000, quantity=2)], discountPercent=10))
    assert q.subtotalCents == 2000
    assert q.discountCents == 200
    assert q.totalCents == 1800

def test_normalize_rejects_negative():
    with pytest.raises(ValueError):
        normalize_feed([{"sku": "x", "price_cents": -1}])