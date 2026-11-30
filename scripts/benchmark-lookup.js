import { performance } from 'node:perf_hooks';

const BOOKINGS = 100_000;
const LOOKUPS = 500;
const bookings = Array.from({ length: BOOKINGS }, (_, index) => ({
  reference: `REF-${index}`,
}));
const bookingsByReference = new Map(
  bookings.map((booking) => [booking.reference, booking]),
);
const references = Array.from(
  { length: LOOKUPS },
  (_, index) => bookings[Math.floor((index * (BOOKINGS - 1)) / (LOOKUPS - 1))].reference,
);

let arrayMatches = 0;
const arrayStart = performance.now();
for (const reference of references) {
  if (bookings.find((booking) => booking.reference === reference)) {
    arrayMatches += 1;
  }
}
const arrayMilliseconds = performance.now() - arrayStart;

let mapMatches = 0;
const mapStart = performance.now();
for (const reference of references) {
  if (bookingsByReference.get(reference)) {
    mapMatches += 1;
  }
}
const mapMilliseconds = performance.now() - mapStart;

console.log(`Array.find: ${arrayMilliseconds.toFixed(3)} ms (${arrayMatches} matches)`);
console.log(`Map.get:    ${mapMilliseconds.toFixed(3)} ms (${mapMatches} matches)`);