# CafeQuest

CafeQuest is a café discovery and review website built with React, Tailwind CSS, Axios, Node.js, Express, and MySQL.

## Main roles

- **Guest/customer:** Browse cafés, search/filter, view café details and menus. Sign up to post reviews and manage their profile.
- **Seller:** An admin-created account is assigned to one café. The seller can complete/edit that café's details, upload menu item images, publish café updates, and reply to reviews for the assigned café only.
- **Admin:** Create café records by entering only the café name, create seller accounts and assign them to a café, and manage cafés, users, sellers, and reviews.

## Naming convention

The backend uses the tutorial-style CommonJS filenames: `app.js`, `db.js`, `cafes.js`, `products.js`, `reviews.js`, `auth.js`, `seller.js`, and `admin.js`.

## Requirements

- Node.js (LTS recommended)
- MySQL 8+
- npm

## 1. Database

1. Open `database/cafequest_db.sql` in MySQL Workbench.
2. Execute the complete script.
3. Confirm that the `cafequest_db` schema and tables were created.

## 2. Backend

Open a terminal in `CafeQuest/server`:

```bash
npm install
```

Copy `.env.example` to `.env` and update your MySQL credentials. Generate a strong JWT secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Put the generated string after `JWT_SECRET=` in `.env`.

Create the first admin:

```bash
npm run create-admin
```

Start the API:

```bash
npm run dev
```

API base URL: `http://localhost:3000`

## 3. Frontend

Open another terminal in `CafeQuest/client`:

```bash
npm install
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`).

## Initial admin credentials

Use the values configured in `server/.env`:

- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`

Change the password after first login. Do not commit `.env` to GitHub.

## How café onboarding works

1. Admin creates a café using **only its name**.
2. Admin creates a seller account and selects the café to assign.
3. Seller signs in and completes the café profile: description, address, coordinates, hours, ambience, Wi-Fi, outlets, price range, contact details, and café photos.
4. Seller adds menu products and uploads an image for each item.

A seller's café ID is always read from the authenticated server-side account. Seller routes do not accept a café ID from the browser for ownership decisions.

## Menu image uploads

Images are stored locally in `server/uploads/menu`. The API serves them from `/uploads/menu/...`. For production deployment, use object storage (for example, S3) and add image type/size scanning and moderation.

## Useful API routes

| Method | Route | Access |
|---|---|---|
| GET | `/api/health` | Public |
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| GET | `/api/auth/me` | Signed in |
| PUT | `/api/auth/profile` | Customer/seller |
| PUT | `/api/auth/password` | Customer/seller |
| GET | `/api/cafes` | Public |
| GET | `/api/cafes/:id` | Public |
| GET | `/api/cafes/:id/products` | Public |
| POST | `/api/cafes/:id/reviews` | Customer |
| GET | `/api/reviews/cafe/:cafeId` | Public |
| POST | `/api/seller/cafe` | Seller |
| PUT | `/api/seller/cafe` | Seller |
| GET/POST/PUT/DELETE | `/api/seller/products` | Seller |
| POST | `/api/seller/updates` | Seller |
| POST | `/api/seller/reviews/:reviewId/reply` | Seller |
| POST | `/api/admin/cafes` | Admin |
| POST | `/api/admin/sellers` | Admin |
| GET | `/api/admin/overview` | Admin |
| GET/DELETE | `/api/admin/users` | Admin |
| DELETE | `/api/admin/cafes/:id` | Admin |
| DELETE | `/api/admin/reviews/:id` | Admin |

## Notes

This is a development starter. Before public deployment, add email verification, password reset, rate limiting, CSRF strategy if using cookies, audit logs, cloud image storage, backups, and a formal moderation/reporting workflow.
