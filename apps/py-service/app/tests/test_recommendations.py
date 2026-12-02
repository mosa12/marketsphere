from app.recommendations import recommend

def test_cold_start_has_reason():
    r = recommend("nobody", 3)
    assert r.reason is not None
    assert len(r.items) <= 3