from fastapi import FastAPI, APIRouter, HTTPException, Response, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
import io
import csv
from pathlib import Path
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

app = FastAPI(title="ShopLab Research API")
api_router = APIRouter(prefix="/api")

ADMIN_PASSWORD = "shoplab2025"

# ---------- Timeline ----------
TIMELINE_STAGES = [
    {"key": "received", "label": "Pedido recebido", "icon": "receipt-text-outline"},
    {"key": "paid", "label": "Pagamento aprovado", "icon": "credit-card-check-outline"},
    {"key": "picking", "label": "Separando pedido", "icon": "package-variant"},
    {"key": "packing", "label": "Embalando", "icon": "package-variant-closed"},
    {"key": "shipped", "label": "Enviado", "icon": "send-outline"},
    {"key": "in_transit", "label": "Em transporte", "icon": "truck-outline"},
    {"key": "out_for_delivery", "label": "Saiu para entrega", "icon": "truck-fast-outline"},
    {"key": "delivered", "label": "Entregue", "icon": "check-circle-outline"},
]
# Simulate real-time progression: seconds per stage from creation
STAGE_TIMING_SECONDS = [0, 15, 45, 90, 150, 220, 300, 400]

# ---------- Models ----------
class Product(BaseModel):
    id: str
    title: str
    brand: str
    category: str
    price: float
    original_price: float
    discount_percent: int
    rating: float
    reviews_count: int
    stock: int
    description: str
    images: List[str]
    tags: List[str] = []
    free_shipping: bool = False

class CategoryModel(BaseModel):
    id: str
    name: str
    icon: str
    image: str

class CouponModel(BaseModel):
    code: str
    percent_off: int
    description: str

class ShippingOption(BaseModel):
    id: str
    name: str
    price: float
    delivery_days: int
    description: str

class Address(BaseModel):
    full_name: str
    street: str
    number: str
    complement: Optional[str] = ""
    neighborhood: str
    city: str
    state: str
    zipcode: str

class CartItem(BaseModel):
    product_id: str
    title: str
    price: float
    image: str
    quantity: int

class OrderCreate(BaseModel):
    session_id: str
    items: List[CartItem]
    subtotal: float
    discount: float
    coupon_code: Optional[str] = None
    shipping_id: str
    shipping_price: float
    total: float
    address: Address
    payment_method: str  # cartao, pix, boleto, carteira

class EventCreate(BaseModel):
    session_id: str
    event_type: str
    screen: Optional[str] = None
    payload: Optional[Dict[str, Any]] = None
    duration_ms: Optional[int] = None
    x: Optional[float] = None
    y: Optional[float] = None

class AdminLogin(BaseModel):
    password: str

# ---------- Seed data ----------
CATEGORIES = [
    {"id": "eletronicos", "name": "Eletrônicos", "icon": "cellphone", "image": "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400"},
    {"id": "moda", "name": "Moda", "icon": "tshirt-crew", "image": "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=400"},
    {"id": "casa", "name": "Casa & Cozinha", "icon": "sofa-outline", "image": "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=400"},
    {"id": "beleza", "name": "Beleza", "icon": "spray-bottle", "image": "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400"},
    {"id": "esporte", "name": "Esportes", "icon": "run", "image": "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400"},
    {"id": "livros", "name": "Livros", "icon": "book-open-outline", "image": "https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400"},
]

PRODUCTS_SEED = [
    # Eletrônicos
    {"title": "Fone Bluetooth Premium Wireless", "brand": "SoundMax", "category": "eletronicos", "price": 349.90, "original_price": 599.90, "rating": 4.7, "reviews_count": 1284, "stock": 42, "images": ["https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800", "https://images.unsplash.com/photo-1583394838336-acd977736f90?w=800"], "tags": ["mais-vendido"], "free_shipping": True, "description": "Fone de ouvido sem fio com cancelamento ativo de ruído, bateria de 40h e som de alta fidelidade."},
    {"title": "Smartphone Ultra 5G 256GB", "brand": "TechPro", "category": "eletronicos", "price": 2499.00, "original_price": 3199.00, "rating": 4.8, "reviews_count": 3421, "stock": 15, "images": ["https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800", "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=800"], "tags": ["lançamento"], "free_shipping": True, "description": "Smartphone 5G com tela AMOLED 6.7'', câmera tripla de 108MP e processador octa-core."},
    {"title": "Notebook Ultra Slim i7 16GB", "brand": "CompuMax", "category": "eletronicos", "price": 4299.00, "original_price": 5499.00, "rating": 4.6, "reviews_count": 892, "stock": 8, "images": ["https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=800"], "tags": ["oferta"], "free_shipping": True, "description": "Notebook ultrafino com processador i7, 16GB RAM, SSD 512GB e tela 14'' Full HD."},
    {"title": "Smartwatch Fit Pro GPS", "brand": "FitTech", "category": "eletronicos", "price": 899.00, "original_price": 1299.00, "rating": 4.5, "reviews_count": 567, "stock": 30, "images": ["https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800"], "tags": [], "free_shipping": True, "description": "Relógio inteligente com GPS, monitor cardíaco, oxímetro e mais de 100 modos esportivos."},
    # Moda
    {"title": "Jaqueta Jeans Feminina Oversized", "brand": "UrbanStyle", "category": "moda", "price": 189.90, "original_price": 289.90, "rating": 4.6, "reviews_count": 412, "stock": 25, "images": ["https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800"], "tags": ["tendência"], "free_shipping": False, "description": "Jaqueta jeans oversized com lavagem clara, ideal para looks despojados e modernos."},
    {"title": "Tênis Casual Confort Branco", "brand": "StepMax", "category": "moda", "price": 259.00, "original_price": 359.00, "rating": 4.7, "reviews_count": 1103, "stock": 60, "images": ["https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800"], "tags": ["mais-vendido"], "free_shipping": True, "description": "Tênis casual com solado emborrachado, palmilha ergonômica e cabedal respirável."},
    {"title": "Camiseta Básica Premium 100% Algodão", "brand": "BasicWear", "category": "moda", "price": 69.90, "original_price": 99.90, "rating": 4.4, "reviews_count": 2891, "stock": 200, "images": ["https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800"], "tags": [], "free_shipping": False, "description": "Camiseta 100% algodão com corte moderno e tecido premium de alta durabilidade."},
    {"title": "Bolsa Feminina Couro Sintético", "brand": "LuxBag", "category": "moda", "price": 179.90, "original_price": 249.90, "rating": 4.3, "reviews_count": 328, "stock": 18, "images": ["https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800"], "tags": [], "free_shipping": True, "description": "Bolsa em couro sintético premium, com alça ajustável e múltiplos compartimentos internos."},
    # Casa
    {"title": "Cafeteira Elétrica 12 Xícaras", "brand": "HomePro", "category": "casa", "price": 249.00, "original_price": 399.00, "rating": 4.5, "reviews_count": 734, "stock": 22, "images": ["https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800"], "tags": ["oferta"], "free_shipping": True, "description": "Cafeteira elétrica com jarra de vidro, filtro permanente e sistema anti-pingo."},
    {"title": "Jogo de Panelas Antiaderente 5 Peças", "brand": "CozinhaLar", "category": "casa", "price": 329.00, "original_price": 499.00, "rating": 4.6, "reviews_count": 512, "stock": 14, "images": ["https://images.unsplash.com/photo-1584990347449-a5d9f2fce2c8?w=800"], "tags": [], "free_shipping": True, "description": "Conjunto de panelas com revestimento antiaderente cerâmico e cabos ergonômicos."},
    {"title": "Luminária LED de Mesa Ajustável", "brand": "LightHome", "category": "casa", "price": 129.90, "original_price": 189.90, "rating": 4.4, "reviews_count": 289, "stock": 45, "images": ["https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800"], "tags": [], "free_shipping": False, "description": "Luminária LED com 3 temperaturas de cor, dimmer touch e porta USB integrada."},
    # Beleza
    {"title": "Kit Skincare Antienvelhecimento 4 Produtos", "brand": "PureSkin", "category": "beleza", "price": 299.00, "original_price": 499.00, "rating": 4.8, "reviews_count": 1892, "stock": 33, "images": ["https://images.unsplash.com/photo-1556228720-195a672e8a03?w=800"], "tags": ["mais-vendido"], "free_shipping": True, "description": "Kit completo com sérum vitamina C, hidratante, protetor solar FPS 50 e creme para os olhos."},
    {"title": "Perfume Feminino Floral 100ml", "brand": "Essence", "category": "beleza", "price": 189.00, "original_price": 289.00, "rating": 4.6, "reviews_count": 654, "stock": 21, "images": ["https://images.unsplash.com/photo-1541643600914-78b084683601?w=800"], "tags": [], "free_shipping": True, "description": "Fragrância floral marcante com notas de jasmim, rosa e baunilha. Duração 8h."},
    # Esporte
    {"title": "Tênis de Corrida Ultra Boost", "brand": "RunFast", "category": "esporte", "price": 549.00, "original_price": 799.00, "rating": 4.7, "reviews_count": 987, "stock": 27, "images": ["https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=800"], "tags": ["tendência"], "free_shipping": True, "description": "Tênis de corrida com tecnologia de amortecimento em gel e solado com alta tração."},
    {"title": "Kit Halteres Ajustáveis 20kg", "brand": "PowerFit", "category": "esporte", "price": 399.00, "original_price": 599.00, "rating": 4.5, "reviews_count": 342, "stock": 11, "images": ["https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=800"], "tags": [], "free_shipping": False, "description": "Par de halteres ajustáveis com discos removíveis, ideal para treino em casa."},
    # Livros
    {"title": "O Poder do Hábito - Best Seller", "brand": "Livraria+", "category": "livros", "price": 39.90, "original_price": 59.90, "rating": 4.9, "reviews_count": 5421, "stock": 100, "images": ["https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800"], "tags": ["mais-vendido"], "free_shipping": False, "description": "Descubra por que fazemos o que fazemos e como transformar nossos hábitos."},
    {"title": "Mindset - A Nova Psicologia do Sucesso", "brand": "Livraria+", "category": "livros", "price": 42.90, "original_price": 64.90, "rating": 4.8, "reviews_count": 2134, "stock": 80, "images": ["https://images.unsplash.com/photo-1512820790803-83ca734da794?w=800"], "tags": [], "free_shipping": False, "description": "Como podemos aprender a cumprir nosso potencial pessoal e profissional."},
]

COUPONS = [
    {"code": "BEMVINDO10", "percent_off": 10, "description": "10% de desconto para novos clientes"},
    {"code": "SHOP20", "percent_off": 20, "description": "20% de desconto em todo o site"},
    {"code": "MEGA30", "percent_off": 30, "description": "30% de desconto - Mega Promoção"},
]

SHIPPING_OPTIONS = [
    {"id": "expressa", "name": "Entrega Expressa", "price": 29.90, "delivery_days": 2, "description": "Chegará em até 2 dias úteis"},
    {"id": "padrao", "name": "Entrega Padrão", "price": 14.90, "delivery_days": 5, "description": "Chegará em até 5 dias úteis"},
    {"id": "economica", "name": "Entrega Econômica", "price": 0, "delivery_days": 10, "description": "Frete Grátis - Chegará em até 10 dias úteis"},
]

BANNERS = [
    {"id": "b1", "title": "MEGA PROMOÇÃO", "subtitle": "Até 70% OFF em Eletrônicos", "cta": "Aproveitar", "image": "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=1200", "color": "#FF6500", "category": "eletronicos"},
    {"id": "b2", "title": "Frete Grátis", "subtitle": "Em compras acima de R$ 199", "cta": "Comprar Agora", "image": "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1200", "color": "#00A650", "category": "moda"},
    {"id": "b3", "title": "Cupom EXTRA", "subtitle": "Use SHOP20 e ganhe 20% OFF", "cta": "Usar Cupom", "image": "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=1200", "color": "#FF9900", "category": "beleza"},
]

@app.on_event("startup")
async def seed_db():
    count = await db.products.count_documents({})
    if count == 0:
        products = []
        for p in PRODUCTS_SEED:
            discount = int(round((1 - p["price"] / p["original_price"]) * 100))
            products.append({
                "id": str(uuid.uuid4()),
                "discount_percent": discount,
                **p,
            })
        await db.products.insert_many(products)
        logging.info(f"Seeded {len(products)} products")

# ---------- Helpers ----------
def strip_id(doc: dict) -> dict:
    if doc and "_id" in doc:
        doc = {k: v for k, v in doc.items() if k != "_id"}
    return doc

def compute_current_stage(created_at: datetime) -> int:
    now = datetime.now(timezone.utc)
    if created_at.tzinfo is None:
        created_at = created_at.replace(tzinfo=timezone.utc)
    elapsed = (now - created_at).total_seconds()
    stage = 0
    for i, t in enumerate(STAGE_TIMING_SECONDS):
        if elapsed >= t:
            stage = i
    return stage

# ---------- Public endpoints ----------
@api_router.get("/")
async def root():
    return {"app": "ShopLab", "status": "ok"}

@api_router.get("/categories")
async def get_categories():
    return CATEGORIES

@api_router.get("/banners")
async def get_banners():
    return BANNERS

@api_router.get("/shipping")
async def get_shipping():
    return SHIPPING_OPTIONS

@api_router.get("/products")
async def get_products(category: Optional[str] = None, q: Optional[str] = None, tag: Optional[str] = None, limit: int = 100):
    query: Dict[str, Any] = {}
    if category:
        query["category"] = category
    if tag:
        query["tags"] = tag
    if q:
        query["$or"] = [
            {"title": {"$regex": q, "$options": "i"}},
            {"brand": {"$regex": q, "$options": "i"}},
            {"description": {"$regex": q, "$options": "i"}},
        ]
    docs = await db.products.find(query, {"_id": 0}).to_list(limit)
    return docs

@api_router.get("/products/{product_id}")
async def get_product(product_id: str):
    doc = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Produto não encontrado")
    related = await db.products.find({"category": doc["category"], "id": {"$ne": product_id}}, {"_id": 0}).to_list(6)
    doc["related"] = related
    # simulated reviews
    doc["reviews"] = [
        {"user": "Ana C.", "rating": 5, "comment": "Produto excelente, superou minhas expectativas!", "date": "há 3 dias"},
        {"user": "Marcos P.", "rating": 4, "comment": "Muito bom, entrega rápida.", "date": "há 1 semana"},
        {"user": "Julia R.", "rating": 5, "comment": "Melhor compra do ano!", "date": "há 2 semanas"},
    ]
    return doc

@api_router.get("/coupons/{code}")
async def validate_coupon(code: str):
    for c in COUPONS:
        if c["code"].upper() == code.upper():
            return c
    raise HTTPException(404, "Cupom inválido")

@api_router.get("/coupons")
async def list_coupons():
    return COUPONS

# ---------- Orders ----------
@api_router.post("/orders")
async def create_order(order: OrderCreate):
    order_id = "SL" + str(uuid.uuid4()).replace("-", "")[:10].upper()
    now = datetime.now(timezone.utc)
    doc = {
        "id": order_id,
        "session_id": order.session_id,
        "items": [i.model_dump() for i in order.items],
        "subtotal": order.subtotal,
        "discount": order.discount,
        "coupon_code": order.coupon_code,
        "shipping_id": order.shipping_id,
        "shipping_price": order.shipping_price,
        "total": order.total,
        "address": order.address.model_dump(),
        "payment_method": order.payment_method,
        "created_at": now.isoformat(),
        "estimated_delivery": (now + timedelta(days=5)).isoformat(),
    }
    await db.orders.insert_one(doc.copy())
    doc.pop("_id", None)
    doc["current_stage"] = 0
    doc["stages"] = TIMELINE_STAGES
    return doc

@api_router.get("/orders/{order_id}")
async def get_order(order_id: str):
    doc = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Pedido não encontrado")
    created_at = datetime.fromisoformat(doc["created_at"])
    doc["current_stage"] = compute_current_stage(created_at)
    doc["stages"] = TIMELINE_STAGES
    doc["stage_timing_seconds"] = STAGE_TIMING_SECONDS
    return doc

@api_router.get("/orders")
async def list_orders(session_id: str):
    docs = await db.orders.find({"session_id": session_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    for d in docs:
        created_at = datetime.fromisoformat(d["created_at"])
        d["current_stage"] = compute_current_stage(created_at)
    return docs

# ---------- Analytics ----------
@api_router.post("/events")
async def log_event(evt: EventCreate):
    doc = {
        "id": str(uuid.uuid4()),
        "session_id": evt.session_id,
        "event_type": evt.event_type,
        "screen": evt.screen,
        "payload": evt.payload or {},
        "duration_ms": evt.duration_ms,
        "x": evt.x,
        "y": evt.y,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    await db.events.insert_one(doc.copy())
    return {"ok": True}

# ---------- Admin ----------
@api_router.post("/admin/login")
async def admin_login(payload: AdminLogin):
    if payload.password != ADMIN_PASSWORD:
        raise HTTPException(401, "Senha incorreta")
    return {"ok": True, "token": "shoplab-admin-token"}

@api_router.get("/admin/dashboard")
async def admin_dashboard():
    total_sessions = len(await db.events.distinct("session_id"))
    total_events = await db.events.count_documents({})
    total_orders = await db.orders.count_documents({})
    total_product_views = await db.events.count_documents({"event_type": "product_view"})
    total_add_to_cart = await db.events.count_documents({"event_type": "add_to_cart"})
    total_remove_from_cart = await db.events.count_documents({"event_type": "remove_from_cart"})
    total_checkout_started = await db.events.count_documents({"event_type": "checkout_started"})
    total_purchases = await db.events.count_documents({"event_type": "purchase_completed"})
    total_banner_clicks = await db.events.count_documents({"event_type": "banner_click"})
    total_coupon_applied = await db.events.count_documents({"event_type": "coupon_applied"})
    total_carts_abandoned = max(0, total_add_to_cart - total_purchases)

    conv_rate = (total_purchases / total_sessions * 100) if total_sessions else 0

    # Avg time per screen
    pipeline_time = [
        {"$match": {"event_type": "screen_time", "duration_ms": {"$ne": None}}},
        {"$group": {"_id": "$screen", "avg_ms": {"$avg": "$duration_ms"}, "count": {"$sum": 1}}},
        {"$sort": {"avg_ms": -1}},
    ]
    screen_time = []
    async for row in db.events.aggregate(pipeline_time):
        screen_time.append({"screen": row["_id"] or "unknown", "avg_ms": round(row["avg_ms"] or 0), "count": row["count"]})

    # Most viewed products
    pipeline_products = [
        {"$match": {"event_type": "product_view"}},
        {"$group": {"_id": "$payload.product_id", "views": {"$sum": 1}, "title": {"$first": "$payload.title"}}},
        {"$sort": {"views": -1}},
        {"$limit": 10},
    ]
    top_products = []
    async for row in db.events.aggregate(pipeline_products):
        top_products.append({"product_id": row["_id"], "title": row.get("title") or "N/A", "views": row["views"]})

    # Shipping preferences
    pipeline_ship = [
        {"$match": {"event_type": "shipping_selected"}},
        {"$group": {"_id": "$payload.shipping_id", "count": {"$sum": 1}}},
    ]
    shipping_pref = []
    async for row in db.events.aggregate(pipeline_ship):
        shipping_pref.append({"shipping_id": row["_id"], "count": row["count"]})

    # Payment preferences
    pipeline_pay = [
        {"$match": {"event_type": "purchase_completed"}},
        {"$group": {"_id": "$payload.payment_method", "count": {"$sum": 1}}},
    ]
    payment_pref = []
    async for row in db.events.aggregate(pipeline_pay):
        payment_pref.append({"payment_method": row["_id"], "count": row["count"]})

    # Heatmap points (last 200 clicks)
    heatmap = await db.events.find(
        {"event_type": "click", "x": {"$ne": None}, "y": {"$ne": None}},
        {"_id": 0, "x": 1, "y": 1, "screen": 1},
    ).sort("timestamp", -1).to_list(200)

    return {
        "kpis": {
            "total_sessions": total_sessions,
            "total_events": total_events,
            "total_orders": total_orders,
            "conversion_rate": round(conv_rate, 2),
            "avg_order_value": 0,
        },
        "funnel": [
            {"stage": "Sessões", "count": total_sessions},
            {"stage": "Visualizações de produto", "count": total_product_views},
            {"stage": "Adicionou ao carrinho", "count": total_add_to_cart},
            {"stage": "Iniciou checkout", "count": total_checkout_started},
            {"stage": "Compra concluída", "count": total_purchases},
        ],
        "engagement": {
            "banner_clicks": total_banner_clicks,
            "coupon_applied": total_coupon_applied,
            "remove_from_cart": total_remove_from_cart,
            "carts_abandoned": total_carts_abandoned,
        },
        "screen_time": screen_time,
        "top_products": top_products,
        "shipping_pref": shipping_pref,
        "payment_pref": payment_pref,
        "heatmap": heatmap,
    }

@api_router.get("/admin/events/export")
async def export_events(session_id: Optional[str] = Query(None)):
    query = {"session_id": session_id} if session_id else {}
    docs = await db.events.find(query, {"_id": 0}).sort("timestamp", 1).to_list(50000)
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["timestamp", "session_id", "event_type", "screen", "duration_ms", "x", "y", "payload"])
    for d in docs:
        writer.writerow([
            d.get("timestamp", ""),
            d.get("session_id", ""),
            d.get("event_type", ""),
            d.get("screen", ""),
            d.get("duration_ms", ""),
            d.get("x", ""),
            d.get("y", ""),
            str(d.get("payload", {})),
        ])
    return Response(content=output.getvalue(), media_type="text/csv", headers={"Content-Disposition": "attachment; filename=shoplab_events.csv"})

@api_router.post("/admin/reset")
async def admin_reset(payload: AdminLogin):
    if payload.password != ADMIN_PASSWORD:
        raise HTTPException(401, "Senha incorreta")
    await db.events.delete_many({})
    await db.orders.delete_many({})
    return {"ok": True}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
