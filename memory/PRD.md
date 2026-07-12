# ShopLab - Product Requirements Document

## Overview
ShopLab is a realistic e-commerce mobile application (Expo/React Native) built exclusively for consumer behavior research. It faithfully reproduces the shopping experience of major e-commerce platforms while collecting UX metrics. All payments, orders and confirmations are simulated internally — no financial data leaves the app.

## Users
- **Participants**: shop through the app; their navigation is instrumented.
- **Researchers**: access an in-app admin dashboard via password (`shoplab2025`).

## Stack
- Frontend: Expo Router 6, React Native 0.81, TypeScript, React Native Reanimated, expo-image, expo-linear-gradient, MaterialCommunityIcons.
- Backend: FastAPI + MongoDB (motor).
- All data mocked; product catalog seeded on startup.

## Features implemented (MVP - Iteration 1)
### Participant experience (PT-BR)
- **Consent gate** (/consent): explicit research consent required on first launch.
- **Home** (tab): sticky header with search, auto-scrolling banner carousel (3 banners), horizontal category chips (6 categories), flash offers, bestsellers, recommended grid.
- **Categories** (tab): full grid of all categories with imagery.
- **Category detail**: product grid with sort (relevance, price asc/desc, rating).
- **Search**: full-text search across title/brand/description.
- **Product detail (PDP)**: image carousel with paging dots, price, discount badge, installments, stock indicator, description, 3 mock reviews, related products carousel, sticky bottom bar with quantity + Add + Buy Now.
- **Cart** (tab): items with qty controls, coupon input (validates against backend list), summary, sticky Checkout CTA.
- **Checkout**: 3-step flow (Address → Shipping → Payment) with animated progress bar. Shipping: 3 options (Express, Standard, Free Economic). Payment: PIX (5% extra discount), Credit Card, Boleto, Digital Wallet.
- **Order success**: animated check circle, order id, simulated e-mail notice, research disclaimer, CTA to tracking or continue shopping.
- **Orders** (tab): list with progress bars and current stage per order.
- **Order Timeline**: 8-stage vertical animated timeline (Pedido recebido → Pagamento aprovado → Separando → Embalando → Enviado → Em transporte → Saiu para entrega → Entregue). Auto-advances by real-time elapsed since order creation (approx 400s to reach delivered). Auto-refresh every 4s.
- **Profile** (tab): theme toggle (light/dark), admin entry, about-research page, reset session.
- **About page**: research disclosures and rights.

### Researcher experience
- **Admin login** (/admin/login): password gate.
- **Dashboard** (/admin/dashboard):
  - KPIs: total sessions, total events, total orders, conversion rate.
  - Conversion funnel (5 stages).
  - Engagement (banner clicks, coupons applied, removals, abandoned carts).
  - Average time per screen (bar chart).
  - Top 5 viewed products.
  - Shipping preference breakdown.
  - Payment method breakdown.
  - Click heatmap mockup.
  - Export CSV of all events (opens URL).
  - Reset research data button.

### Analytics events captured
`consent_given`, `screen_view`, `screen_time`, `search`, `banner_click`, `category_click`, `product_view`, `product_view_duration`, `add_to_cart`, `remove_from_cart`, `update_cart_qty`, `coupon_applied`, `checkout_started`, `shipping_selected`, `payment_method_selected`, `purchase_completed`, `buy_now`, `click`.

## Backend endpoints
- `GET /api/categories`, `GET /api/banners`, `GET /api/shipping`
- `GET /api/products` (filters: category, q, tag)
- `GET /api/products/{id}` (returns product + related + reviews)
- `GET /api/coupons/{code}`, `GET /api/coupons`
- `POST /api/orders`, `GET /api/orders/{id}`, `GET /api/orders?session_id=`
- `POST /api/events`
- `POST /api/admin/login`, `GET /api/admin/dashboard`, `GET /api/admin/events/export`, `POST /api/admin/reset`

## Design
- Palette: Orange brand (#FF6500), Green success (#00A650) for shipping/discounts. Full light/dark themes with toggle in Profile.
- Bottom tab navigation (5 tabs) with cart badge.
- Material Design–inspired components, animated timeline, animated success screen, sticky headers/CTAs, toasts for feedback (no Alerts).

## Non-goals
- No real payment processing.
- No real user accounts or personal data.
- No external delivery integration.
