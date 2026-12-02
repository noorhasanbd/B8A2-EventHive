# EventHive API

Event and ticket booking backend. Organizers create and manage events, and users book tickets against a seat-count inventory. Built as a modular, layered Express application (route, controller, service) on raw PostgreSQL.

| | |
|---|---|
| **Live URL** | https://b8-a2-event-hive-chi.vercel.app |
| **GitHub** | https://github.com/noorhasanbd/B8A2-EventHive |
| **Interview videos** | [Video 1](https://drive.google.com/file/d/18kTOglZtOFzVAApDGAsAwbUdeDMwcSCa/view?usp=sharing) · [Video 2](https://drive.google.com/file/d/1rXIfprYNPoqIzlyKa-5Zkto7JXrs_0bm/view?usp=sharing) |
| **Author** | Md Noor Hasan |

---

## Table of contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Project structure](#project-structure)
4. [Setup](#setup)
5. [Environment variables](#environment-variables)
6. [Database schema](#database-schema)
7. [Authentication and roles](#authentication-and-roles)
8. [Response format](#response-format)
9. [API reference](#api-reference)
10. [Deployment](#deployment)

---

## Features

- Signup and login with bcrypt password hashing and JWT authentication
- Role-based access: `attendee` and `organizer`
- Organizers create, update and delete their own events
- Public event listing with case-insensitive search on title and description
- Ticket booking with automatic price calculation and seat inventory
- Booking cancellation that returns seats to the event
- Transactions with row locking, so the last seat cannot be sold twice
- Database-level `CHECK`, `UNIQUE`, `NOT NULL` and foreign key constraints
- Centralized error handling with a custom `AppError` class

## Tech stack

| Technology | Use |
|---|---|
| Node.js (22.x or later) | Runtime |
| TypeScript (strict mode) | Language |
| Express 5.x | Web framework |
| PostgreSQL (Neon) | Database, accessed with the native `pg` Pool, no ORM |
| bcryptjs | Password hashing (10 salt rounds) |
| jsonwebtoken | Token signing and verification |
| tsup | Bundles the app into `dist/server.js` for deployment |
| tsx | Runs TypeScript in development |

All SQL uses parameterized queries (`$1, $2, ...`). User input is never concatenated into SQL text.

## Project structure

```
.
├




cat > README.md << 'EOF'
# EventHive API

Event and ticket booking backend. Organizers create and manage events, and users book tickets against a seat-count inventory. Built as a modular, layered Express application (route, controller, service) on raw PostgreSQL.

| | |
|---|---|
| **Live URL** | https://b8-a2-event-hive-chi.vercel.app |
| **GitHub** | https://github.com/noorhasanbd/B8A2-EventHive |
| **Interview videos** | [Video 1](https://drive.google.com/file/d/18kTOglZtOFzVAApDGAsAwbUdeDMwcSCa/view?usp=sharing) · [Video 2](https://drive.google.com/file/d/1rXIfprYNPoqIzlyKa-5Zkto7JXrs_0bm/view?usp=sharing) |
| **Author** | Md Noor Hasan |

---

## Table of contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Project structure](#project-structure)
4. [Setup](#setup)
5. [Environment variables](#environment-variables)
6. [Database schema](#database-schema)
7. [Authentication and roles](#authentication-and-roles)
8. [Response format](#response-format)
9. [API reference](#api-reference)
10. [Deployment](#deployment)

---

## Features

- Signup and login with bcrypt password hashing and JWT authentication
- Role-based access: `attendee` and `organizer`
- Organizers create, update and delete their own events
- Public event listing with case-insensitive search on title and description
- Ticket booking with automatic price calculation and seat inventory
- Booking cancellation that returns seats to the event
- Transactions with row locking, so the last seat cannot be sold twice
- Database-level `CHECK`, `UNIQUE`, `NOT NULL` and foreign key constraints
- Centralized error handling with a custom `AppError` class

## Tech stack

| Technology | Use |
|---|---|
| Node.js (22.x or later) | Runtime |
| TypeScript (strict mode) | Language |
| Express 5.x | Web framework |
| PostgreSQL (Neon) | Database, accessed with the native `pg` Pool, no ORM |
| bcryptjs | Password hashing (10 salt rounds) |
| jsonwebtoken | Token signing and verification |
| tsup | Bundles the app into `dist/server.js` for deployment |
| tsx | Runs TypeScript in development |

All SQL uses parameterized queries (`$1, $2, ...`). User input is never concatenated into SQL text.

## Project structure

```
.
├── README.md
├── package.json
├── tsconfig.json
├── tsup.config.ts
├── vercel.json
├── .env.example
└── src/
    ├── app.ts                      # Express app, middleware, route binding
    ├── server.ts                   # DB init and HTTP listener
    ├── config/
    │   └── index.ts                # Environment variable loader
    ├── db/
    │   └── index.ts                # pg Pool and table creation
    ├── middleware/
    │   ├── auth.middleware.ts      # authenticate and authorize
    │   └── error.middleware.ts     # Centralized error handler
    ├── types/
    │   └── express.d.ts            # Adds req.user to Express Request
    ├── utils/
    │   └── AppError.ts             # Custom error class
    └── modules/
        ├── auth/                   # signup, login
        ├── users/                  # user types and queries (used by auth)
        ├── event/                  # event CRUD and search
        └── booking/                # book, list, cancel
```

Each module follows `route -> controller -> service`. Routes map URLs to controllers, controllers validate input and shape responses, and services hold the business rules and SQL.

## Setup

### Prerequisites

- Node.js 22 or later
- A PostgreSQL database (this project uses [Neon](https://neon.com))

### Steps

```bash
# 1. Clone the repository
git clone https://github.com/noorhasanbd/B8A2-EventHive.git
cd B8A2-EventHive

# 2. Install dependencies
npm install

# 3. Create your environment file and fill in the values
cp .env.example .env

# 4. Start the development server (auto-restarts on changes)
npm run dev
```

The server creates the `users`, `events` and `bookings` tables on startup if they do not exist.

### Scripts

| Command | Description |
|---|---|
| `npm run dev` | Run with `tsx watch` for development |
| `npm run build` | Bundle `src/server.ts` into `dist/server.js` with tsup |
| `npm start` | Run the bundled build: `node dist/server.js` |

## Environment variables

Create a `.env` file in the project root. `.env.example`:

```env
PORT=5000
DATABASE_URL=postgresql://<user>:<password>@<host>/<database>?sslmode=require
JWT_SECRET=replace_with_a_long_random_string
JWT_EXPIRES_IN=7d
```

| Variable | Description |
|---|---|
| `PORT` | Port the server listens on. Set by the host in production |
| `DATABASE_URL` | PostgreSQL connection string (Neon) |
| `JWT_SECRET` | Secret used to sign tokens. Generate one with `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"` |
| `JWT_EXPIRES_IN` | Token lifetime, for example `7d` |

`.env` is listed in `.gitignore` and is never committed.

## Database schema

### users

| Column | Type | Constraints |
|---|---|---|
| id | SERIAL | Primary key |
| name | VARCHAR(255) | NOT NULL |
| email | VARCHAR(255) | NOT NULL, UNIQUE |
| password | VARCHAR(255) | NOT NULL (bcrypt hash, never returned) |
| role | VARCHAR(20) | NOT NULL, default `attendee`, CHECK in (`attendee`, `organizer`) |
| created_at, updated_at | TIMESTAMPTZ | NOT NULL, default `NOW()` |

### events

| Column | Type | Constraints |
|---|---|---|
| id | SERIAL | Primary key |
| title, category, location | VARCHAR | NOT NULL |
| description | TEXT | NOT NULL |
| date | TIMESTAMPTZ | NOT NULL |
| total_seats | INT | NOT NULL, CHECK `> 0` |
| available_seats | INT | NOT NULL, CHECK between `0` and `total_seats` |
| price | NUMERIC(10,2) | NOT NULL, CHECK `>= 0` |
| organizer_id | INT | NOT NULL, foreign key to `users(id)` |
| created_at, updated_at | TIMESTAMPTZ | NOT NULL, default `NOW()` |

### bookings

| Column | Type | Constraints |
|---|---|---|
| id | SERIAL | Primary key |
| event_id | INT | NOT NULL, foreign key to `events(id)` with `ON DELETE CASCADE` |
| attendee_id | INT | NOT NULL, foreign key to `users(id)` |
| tickets_booked | INT | NOT NULL, CHECK `> 0` |
| total_price | NUMERIC(10,2) | NOT NULL, calculated as `tickets_booked * event.price` |
| status | VARCHAR(20) | NOT NULL, default `confirmed`, CHECK in (`confirmed`, `cancelled`) |
| created_at, updated_at | TIMESTAMPTZ | NOT NULL, default `NOW()` |

`updated_at` is refreshed explicitly on every update, including event edits, booking cancellation and seat changes.

## Authentication and roles

- The JWT payload is `{ "id": <user id>, "role": "<role>" }`.
- Protected endpoints read the token from the `Authorization` header. Both `Authorization: Bearer <token>` and `Authorization: <token>` are accepted.
- Missing, malformed, expired or invalid token: `401`.
- Valid token but insufficient role or ownership: `403`.
- For endpoints with a resource id, the resource is checked first (`404`), then ownership (`403`).

| Role | Allowed actions |
|---|---|
| `attendee` | Register and log in, browse and search events, book tickets, view and cancel own bookings |
| `organizer` | Everything an attendee can do (except booking their own events), plus create, update and delete their own events |

## Response format

Success:

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

Validation error:

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

Business-rule errors return `success: false` and a clear `message`. Stack traces and raw SQL errors are never exposed.

### Status codes

| Code | Meaning |
|---|---|
| 200 | Successful GET, PATCH, DELETE |
| 201 | Resource created |
| 400 | Validation failure, insufficient seats, event already passed, deletion blocked by confirmed bookings, `total_seats` below tickets sold |
| 401 | Missing, expired or invalid token |
| 403 | Wrong role, organizer booking their own event, or resource owned by another user |
| 404 | Resource not found |
| 409 | Duplicate email, or booking already cancelled |
| 500 | Unexpected server error |

---

## API reference

Base URL: `https://b8-a2-event-hive-chi.vercel.app/api/v1` (locally `http://localhost:5000/api/v1`)

| # | Method | Endpoint | Access |
|---|---|---|---|
| 1 | POST | `/auth/signup` | Public |
| 2 | POST | `/auth/login` | Public |
| 3 | POST | `/events` | Organizer |
| 4 | GET | `/events` | Public |
| 5 | GET | `/events/:id` | Public |
| 6 | PATCH | `/events/:id` | Organizer (owner) |
| 7 | DELETE | `/events/:id` | Organizer (owner) |
| 8 | POST | `/bookings` | Any authenticated user |
| 9 | GET | `/bookings` | Any authenticated user |
| 10 | PATCH | `/bookings/:id/cancel` | Any authenticated user (booking owner) |

### 1. Signup

`POST /auth/signup` (public)

`role` is optional and defaults to `attendee`. Only `attendee` and `organizer` are accepted.

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

**201 Created**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

Errors: `400` validation failure, `409` email already registered.

### 2. Login

`POST /auth/login` (public)

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

**200 OK**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

Errors: `400` validation failure, `401` invalid email or password (same message for both cases).

### 3. Create event

`POST /events` (organizer only)

Header: `Authorization: Bearer <JWT_TOKEN>`

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

`organizer_id` is taken from the verified token, never from the body. `available_seats` starts equal to `total_seats`.

**201 Created**

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

Errors: `400` validation failure, `401` missing or invalid token, `403` caller is not an organizer.

### 4. Get all events

`GET /events` or `GET /events?search=TypeScript` (public)

`search` is optional. It is a case-insensitive partial match (`ILIKE`) on title or description. Results are ordered by `created_at` descending. An empty result returns `200` with `"data": []`.

**200 OK**

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

### 5. Get event by ID

`GET /events/:id` (public)

**200 OK**

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

Errors: `400` invalid id, `404` event not found.

### 6. Update event

`PATCH /events/:id` (organizer who created the event)

Header: `Authorization: Bearer <JWT_TOKEN>`

Updatable fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`. At least one is required, and only the fields sent are changed.

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

Seat rule: when `total_seats` is updated, `available_seats = new_total_seats - confirmed tickets sold`. If that would be negative, the request is rejected with `400`. Changing `price` affects only future bookings.

**200 OK**

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```

Errors: `400` validation failure, empty body, or `total_seats` below tickets sold; `401`; `403` not the owner; `404` event not found.

### 7. Delete event

`DELETE /events/:id` (organizer who created the event)

Header: `Authorization: Bearer <JWT_TOKEN>`

An event with any confirmed booking cannot be deleted. Remaining cancelled bookings are removed with the event (cascade).

**200 OK**

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

Errors: `400` event has confirmed bookings, `401`, `403` not the owner, `404` event not found.

### 8. Book tickets

`POST /bookings` (any authenticated user)

Header: `Authorization: Bearer <JWT_TOKEN>`

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

Rules, checked in this order:

1. Event not found: `404`
2. The caller is the event's organizer: `403`
3. The event date has passed: `400`
4. Not enough available seats: `400`
5. `total_price = event.price * tickets_booked`; seats are decremented and the booking is inserted in one transaction

**201 Created**

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

Errors: `400` validation failure, insufficient seats or event already passed; `401`; `403` organizer booking their own event; `404` event not found.

### 9. Get my bookings

`GET /bookings` (any authenticated user)

Header: `Authorization: Bearer <JWT_TOKEN>`

Returns only the caller's bookings, newest first. An empty list returns `200` with `"data": []`.

**200 OK**

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

Errors: `401` missing or invalid token.

### 10. Cancel booking

`PATCH /bookings/:id/cancel` (the user who owns the booking)

Header: `Authorization: Bearer <JWT_TOKEN>`

Rules, checked in this order:

1. Booking not found: `404`
2. The booking belongs to another user: `403`
3. The booking is already cancelled: `409`
4. The event date has passed: `400`
5. The status becomes `cancelled` and `tickets_booked` is added back to the event's `available_seats`, in one transaction

**200 OK**

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

Errors: `400` invalid id or event already passed, `401`, `403` booking belongs to another user, `404` booking not found, `409` already cancelled.

---

## Deployment

- **Backend:** Vercel, using `vercel.json` with the bundled `dist/server.js`
- **Database:** Neon PostgreSQL

Build and run locally the same way production does:

```bash
npm run build
npm start
```

Environment variables (`DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`) are configured in the hosting dashboard. `PORT` is provided by the host.

## Interview video

| Video | Link | Question answered |
|---|---|---|
| 1 | https://drive.google.com/file/d/18kTOglZtOFzVAApDGAsAwbUdeDMwcSCa/view?usp=sharing | *(question number and title)* |
| 2 | https://drive.google.com/file/d/1rXIfprYNPoqIzlyKa-5Zkto7JXrs_0bm/view?usp=sharing | *(question number and title)* |
