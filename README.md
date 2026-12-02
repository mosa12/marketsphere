# MarketSphere — Multi-Vendor Marketplace (Working Demo)

## Quick Start
```bash
cp .env.example .env
docker compose up --build -d

Then open:

Storefront: http://localhost:3000

API: http://localhost:4000/api

Swagger: http://localhost:4000/api/docs

FastAPI: http://localhost:8000/docs

Postgres: localhost:5432 (user: market / pass: market / db: marketsphere)

Default Users (password: Password123!)
admin@market.test — marketplace administrator

seller1@market.test — seller (owns "Nova Electronics")

seller2@market.test — seller (owns "Leafy Goods")

customer@market.test — customer

warehouse@market.test — warehouse operator

support@market.test — support agent