# API reference (quick list)

**Base URL:** `{{baseUrl}}` — local `http://localhost:3000`, or your API Gateway URL after deploy.

**Headers (JSON bodies):** `Content-Type: application/json`

**Response shape:** `{ "success": true, "data": ... }` or `{ "success": false, "error": "..." }`

---

## Root & health

| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | API name and route map |
| GET | `/health` | DB connectivity |

---

## Guests `/api/guests`

| Method | Path | Body / query |
|--------|------|----------------|
| GET | `/api/guests` | Query: `limit`, `offset` |
| GET | `/api/guests/:id` | |
| POST | `/api/guests` | `first_name`, `last_name`, `email` (required); `phone` optional |
| PUT | `/api/guests/:id` | Partial update fields |
| DELETE | `/api/guests/:id` | Fails if guest has active bookings |

**Create example:**

```json
{
  "first_name": "Jane",
  "last_name": "Doe",
  "email": "jane@example.com",
  "phone": "+919876543210"
}
```

---

## Rooms `/api/rooms`

| Method | Path | Body / query |
|--------|------|----------------|
| GET | `/api/rooms` | List all |
| GET | `/api/rooms/available` | Query: `check_in`, `check_out` (YYYY-MM-DD) |
| GET | `/api/rooms/:id` | |
| POST | `/api/rooms` | `room_number`, `room_type`, `price_per_night` (required) |
| PUT | `/api/rooms/:id` | Partial update |
| DELETE | `/api/rooms/:id` | |

**Room status:** `available` \| `occupied` \| `maintenance` \| `reserved`

**Create example:**

```json
{
  "room_number": "101",
  "room_type": "Deluxe",
  "floor": 1,
  "price_per_night": 4500,
  "capacity": 2,
  "status": "available",
  "amenities": ["wifi", "ac"]
}
```

---

## Bookings `/api/bookings`

| Method | Path | Body / query |
|--------|------|----------------|
| GET | `/api/bookings` | Query: `guest_id`, `status` (optional) |
| GET | `/api/bookings/:id` | Includes guest + room details |
| POST | `/api/bookings` | `guest_id`, `room_id`, `check_in`, `check_out` |
| PATCH | `/api/bookings/:id/status` | `{ "status": "..." }` |
| DELETE | `/api/bookings/:id` | Cancels booking |

**Booking status:** `pending` \| `confirmed` \| `checked_in` \| `checked_out` \| `cancelled`

**Create example:**

```json
{
  "guest_id": "uuid",
  "room_id": "uuid",
  "check_in": "2026-12-01",
  "check_out": "2026-12-05",
  "notes": "Late arrival"
}
```

---

## Postman collection

Import:

`docs/postman/Hotel-Management-API.postman_collection.json`

1. Postman → **Import** → select that file  
2. Collection **Variables** → set `baseUrl` to your deployed or local URL  
3. Run **Suggested flow** or individual folders  