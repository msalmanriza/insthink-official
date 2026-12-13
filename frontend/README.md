# Insthink Official — Frontend

React 19 + TypeScript + Vite storefront and admin dashboard. The app talks to the
Express/MongoDB API in `../backend`.

## Requirements

- Node.js 18+
- MongoDB running locally (or a reachable MongoDB connection string)
- The backend dependencies installed (`cd ../backend && npm install`)

## Run locally

1. Configure the backend:

   ```powershell
   cd ../backend
   Copy-Item .env.example .env   # only if .env is missing
   npm install
   npm run seed                  # creates the admin, demo customer, categories and products
   npm run dev                   # API on http://localhost:5000
   ```

2. Configure the frontend:

   ```powershell
   cd ../frontend
   npm install
   npm run dev                   # app on http://localhost:5173
   ```

   The API base URL defaults to `http://localhost:5000/api`. Override it with a
   `frontend/.env` file:

   ```dotenv
   VITE_API_URL=http://localhost:5000/api
   ```

## Seed accounts

| Role     | Email                    | Password      |
| -------- | ------------------------ | ------------- |
| Admin    | `admin@insthink.com`     | `Admin123!`   |
| Customer | `customer@insthink.com`  | `Customer123!`|

## End-to-end checklist

1. Start MongoDB, the backend (`npm run dev` in `backend/`) and the frontend
   (`npm run dev` in `frontend/`).
2. Open `http://localhost:5173` and confirm the storefront lists the seeded
   products.
3. Register or sign in as the demo customer, add a product to the cart, go
   through checkout, and confirm the order appears under **Account → Orders**.
4. Sign in at `/login` with the admin account, open `/admin`, and verify product,
   category, order, customer and inventory screens load from the API.
5. Create a product/category/customer and place an order to confirm writes reach
   MongoDB (refresh the page to prove data is not coming from local storage).

## Notes

- If the API is unreachable, the storefront falls back to the bundled catalog in
  `src/data/catalog.ts`; admin screens show an error toast instead.
- Product photos are stored as base64 data URLs in MongoDB, so the backend raises
  its JSON body limit to `8mb`.
- Auth tokens are kept in `localStorage` under `insthink.token`.
- Quality checks:

  ```powershell
  npm run lint
  npm run build
  cd ../backend
  npm run typecheck
  ```
