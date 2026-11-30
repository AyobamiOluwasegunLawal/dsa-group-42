# Build 4 API examples

Start the server with `npm start`. The API listens on port 3000 by default.
Every write request uses `x-user-id` to identify its caller.

## 1. Create an event

```sh
curl -i -X POST http://localhost:3000/api/events \
  -H 'content-type: application/json' \
  -H 'x-user-id: organizer-1' \
  -d '{
    "title": "Lagos Tech Meetup",
    "city": "Lagos",
    "venue": "Civic Centre",
    "date": "2026-12-05T17:00:00Z"
  }'
```

Copy the returned event `id` for the next two requests.

## 2. Add a ticket tier

```sh
curl -i -X POST http://localhost:3000/api/events/EVENT_ID/tiers \
  -H 'content-type: application/json' \
  -H 'x-user-id: organizer-1' \
  -d '{"name":"General","priceCents":500000,"capacity":100}'
```

Copy the returned tier `id` for the booking request.

## 3. Publish the event

```sh
curl -i -X POST http://localhost:3000/api/events/EVENT_ID/publish \
  -H 'x-user-id: organizer-1'
```

## 4. Search public events

```sh
curl -i 'http://localhost:3000/api/events?q=meetup&city=lagos&maxPriceCents=500000&sortBy=price'
```

Supported query parameters are `q`, `city`, `from`, `to`, `maxPriceCents`,
`onlyAvailable` (`true` or `false`), and `sortBy` (`date`, `price`, or
`availability`).

## 5. Book tickets

```sh
curl -i -X POST http://localhost:3000/api/bookings \
  -H 'content-type: application/json' \
  -H 'x-user-id: attendee-1' \
  -d '{
    "eventId": "EVENT_ID",
    "tierId": "TIER_ID",
    "attendeeName": "Ada",
    "quantity": 2
  }'
```

Copy the returned booking `reference` for payment and cancellation.

## 6. Pay for a booking

```sh
curl -i -X POST http://localhost:3000/api/bookings/BOOKING_REFERENCE/pay \
  -H 'content-type: application/json' \
  -H 'x-user-id: attendee-1' \
  -d '{}'
```

To simulate a decline (no card number is sent), use `-d '{"decline":true}'`.
The booking remains pending and can be retried.

## 7. Cancel an unpaid booking

```sh
curl -i -X POST http://localhost:3000/api/bookings/BOOKING_REFERENCE/cancel \
  -H 'x-user-id: attendee-1'
```
