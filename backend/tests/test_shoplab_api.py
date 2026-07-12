"""ShopLab backend API tests."""
import os
import time
import pytest
import requests

BASE_URL = os.environ.get(
    "EXPO_PUBLIC_BACKEND_URL",
    "https://ecommerce-study-3.preview.emergentagent.com",
).rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def s():
    sess = requests.Session()
    sess.headers.update({"Content-Type": "application/json"})
    return sess


# ---------- Public catalog ----------
class TestCatalog:
    def test_root(self, s):
        r = s.get(f"{API}/")
        assert r.status_code == 200
        assert r.json().get("status") == "ok"

    def test_categories(self, s):
        r = s.get(f"{API}/categories")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list) and len(data) >= 6
        assert {"id", "name", "icon", "image"}.issubset(data[0].keys())

    def test_banners(self, s):
        r = s.get(f"{API}/banners")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list) and len(data) >= 1
        assert "title" in data[0]

    def test_shipping(self, s):
        r = s.get(f"{API}/shipping")
        assert r.status_code == 200
        ids = [x["id"] for x in r.json()]
        assert "expressa" in ids and "padrao" in ids and "economica" in ids

    def test_products_list(self, s):
        r = s.get(f"{API}/products")
        assert r.status_code == 200
        products = r.json()
        assert isinstance(products, list) and len(products) >= 10
        p = products[0]
        assert "_id" not in p
        for key in ("id", "title", "price", "images", "category"):
            assert key in p

    def test_products_filter_category(self, s):
        r = s.get(f"{API}/products", params={"category": "eletronicos"})
        assert r.status_code == 200
        for p in r.json():
            assert p["category"] == "eletronicos"

    def test_product_detail(self, s):
        products = s.get(f"{API}/products").json()
        pid = products[0]["id"]
        r = s.get(f"{API}/products/{pid}")
        assert r.status_code == 200
        data = r.json()
        assert "_id" not in data
        assert "related" in data and isinstance(data["related"], list)
        assert "reviews" in data and len(data["reviews"]) >= 1
        assert data["id"] == pid

    def test_product_detail_404(self, s):
        r = s.get(f"{API}/products/nonexistent-id")
        assert r.status_code == 404

    def test_coupon_valid(self, s):
        r = s.get(f"{API}/coupons/BEMVINDO10")
        assert r.status_code == 200
        data = r.json()
        assert data["code"] == "BEMVINDO10"
        assert data["percent_off"] == 10

    def test_coupon_invalid(self, s):
        r = s.get(f"{API}/coupons/INVALID")
        assert r.status_code == 404


# ---------- Orders ----------
class TestOrders:
    SESSION_ID = f"TEST_sess_{int(time.time())}"
    order_id = None

    def _payload(self, s):
        product = s.get(f"{API}/products").json()[0]
        return {
            "session_id": self.SESSION_ID,
            "items": [{
                "product_id": product["id"],
                "title": product["title"],
                "price": product["price"],
                "image": product["images"][0],
                "quantity": 2,
            }],
            "subtotal": product["price"] * 2,
            "discount": 0,
            "coupon_code": None,
            "shipping_id": "padrao",
            "shipping_price": 14.90,
            "total": product["price"] * 2 + 14.90,
            "address": {
                "full_name": "Teste Silva",
                "street": "Rua Teste",
                "number": "100",
                "complement": "Apto 1",
                "neighborhood": "Centro",
                "city": "São Paulo",
                "state": "SP",
                "zipcode": "01000-000",
            },
            "payment_method": "pix",
        }

    def test_create_order(self, s):
        r = s.post(f"{API}/orders", json=self._payload(s))
        assert r.status_code == 200, r.text
        data = r.json()
        assert "id" in data and data["id"].startswith("SL")
        assert data["current_stage"] == 0
        assert isinstance(data["stages"], list) and len(data["stages"]) == 8
        assert data["payment_method"] == "pix"
        TestOrders.order_id = data["id"]

    def test_get_order(self, s):
        assert TestOrders.order_id, "order not created"
        r = s.get(f"{API}/orders/{TestOrders.order_id}")
        assert r.status_code == 200
        data = r.json()
        assert data["id"] == TestOrders.order_id
        assert data["current_stage"] in range(0, 8)
        assert "stage_timing_seconds" in data

    def test_list_orders_by_session(self, s):
        r = s.get(f"{API}/orders", params={"session_id": TestOrders.SESSION_ID})
        assert r.status_code == 200
        orders = r.json()
        assert any(o["id"] == TestOrders.order_id for o in orders)


# ---------- Events ----------
class TestEvents:
    SESSION_ID = f"TEST_evt_{int(time.time())}"

    def test_log_event(self, s):
        r = s.post(f"{API}/events", json={
            "session_id": self.SESSION_ID,
            "event_type": "product_view",
            "screen": "home",
            "payload": {"product_id": "x1", "title": "Test"},
        })
        assert r.status_code == 200
        assert r.json().get("ok") is True

    def test_log_click_event(self, s):
        r = s.post(f"{API}/events", json={
            "session_id": self.SESSION_ID,
            "event_type": "click",
            "screen": "home",
            "x": 100.0, "y": 200.0,
        })
        assert r.status_code == 200


# ---------- Admin ----------
class TestAdmin:
    def test_admin_login_wrong(self, s):
        r = s.post(f"{API}/admin/login", json={"password": "wrong"})
        assert r.status_code == 401

    def test_admin_login_ok(self, s):
        r = s.post(f"{API}/admin/login", json={"password": "shoplab2025"})
        assert r.status_code == 200
        assert r.json().get("ok") is True

    def test_admin_dashboard(self, s):
        r = s.get(f"{API}/admin/dashboard")
        assert r.status_code == 200
        d = r.json()
        for key in ("kpis", "funnel", "engagement", "screen_time", "top_products",
                    "shipping_pref", "payment_pref", "heatmap"):
            assert key in d, f"missing {key}"
        assert isinstance(d["funnel"], list) and len(d["funnel"]) == 5
        assert "total_sessions" in d["kpis"]

    def test_admin_events_export(self, s):
        r = s.get(f"{API}/admin/events/export")
        assert r.status_code == 200
        assert "text/csv" in r.headers.get("content-type", "")
        # Header row
        first = r.text.splitlines()[0]
        assert "timestamp" in first and "event_type" in first
