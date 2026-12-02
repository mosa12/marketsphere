from .models import QuoteRequest, QuoteResponse

def price_quote(req: QuoteRequest) -> QuoteResponse:
    subtotal = sum(i.priceCents * i.quantity for i in req.items)
    discount = int(round(subtotal * (req.discountPercent / 100.0)))
    discount = min(discount, subtotal)
    return QuoteResponse(subtotalCents=subtotal, discountCents=discount, totalCents=subtotal - discount)

# Bulk feed normalization: uppercase SKU, trim, coerce price
def normalize_feed(rows: list[dict]) -> list[dict]:
    out = []
    for r in rows:
        price = r.get("price_cents")
        if price is None or int(price) < 0:
            raise ValueError("invalid price")
        out.append({
            "sku": str(r["sku"]).strip().upper(),
            "name": str(r.get("name", "")).strip(),
            "price_cents": int(price)
        })
    return out