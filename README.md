# PRS Backend — Express.js REST API

Product Review System backend built with **Express.js**, **SQLite** (via `better-sqlite3`), and **express-validator**.

## Getting Started

```bash
npm install
npm run dev   # development (nodemon)
npm start     # production
```

Server runs on **http://localhost:5000** by default.

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/reviews` | List all reviews (filter: `?product_id=&status=`) |
| GET | `/api/reviews/products` | Product summary with avg ratings |
| GET | `/api/reviews/:id` | Get single review |
| POST | `/api/reviews` | Create new review |
| PUT | `/api/reviews/:id` | Full update of a review |
| PATCH | `/api/reviews/:id/status` | Update status only |
| DELETE | `/api/reviews/:id` | Delete a review |

## Request Body (POST / PUT)

```json
{
  "product_id": 1,
  "user_id": 101,
  "username": "Alice",
  "rating": 5,
  "review_text": "Great product!",
  "status": "Visible"
}
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `5000` | Server port |
| `FRONTEND_URL` | `http://localhost:3000` | Allowed CORS origin |

## Database

SQLite database is auto-created at `database.sqlite` on first run with sample seed data.

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js 4.x
- **Database**: SQLite via `better-sqlite3`
- **Validation**: `express-validator`
- **Dev**: `nodemon`
