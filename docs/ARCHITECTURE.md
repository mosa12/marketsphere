Browser (Next.js) ──▶ Express API ──▶ PostgreSQL (system of record)
│
├──▶ Redis (cache + BullMQ)
└──▶ FastAPI (pricing + recommendations)


- **Next.js** owns UI + auth tokens (localStorage demo; use httpOnly cookies in production).
- **Express** owns all business entities: users, sellers, products, inventory, orders, payments, returns, reviews, settlements.
- **FastAPI** is stateless: pricing computation, feed normalization, recommendations. It does NOT own database entities.
- **PostgreSQL** is the only writer of commerce state.
- **Redis** stores session-adjacent data and BullMQ job queues.