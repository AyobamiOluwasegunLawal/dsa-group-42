import { DomainError } from './errors.js';
import { newId, newReference } from './ids.js';
import { Queue } from './waitlistQueue.js';

function fail(message, code) {
  throw new DomainError(message, code);
}

function requireStore(store) {
  if (
    !store
    || !(store.events instanceof Map)
    || !(store.bookings instanceof Map)
    || !(store.bookingsByReference instanceof Map)
  ) {
    fail('A valid store is required', 'VALIDATION');
  }
}

function requireNonEmptyString(value, label) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    fail(`${label} must be a non-empty string`, 'VALIDATION');
  }

  return value.trim();
}

function requirePositiveInteger(value, label) {
  if (!Number.isSafeInteger(value) || value <= 0) {
    fail(`${label} must be a positive safe integer`, 'VALIDATION');
  }
}

function getEvent(store, eventId) {
  const event = store.events.get(eventId);
  if (!event) {
    fail('Event not found', 'NOT_FOUND');
  }
  return event;
}

function getTier(event, tierId) {
  const tier = event.tiers.get(tierId);
  if (!tier) {
    fail('Ticket tier not found', 'NOT_FOUND');
  }
  return tier;
}

function uniqueId(map) {
  let id = newId();
  while (map.has(id)) {
    id = newId();
  }
  return id;
}

export function createStore() {
  return {
    events: new Map(),
    bookings: new Map(),
    bookingsByReference: new Map(),
  };
}

export function createEvent(store, options) {
  requireStore(store);

  if (!options || typeof options !== 'object' || Array.isArray(options)) {
    fail('Event details are required', 'VALIDATION');
  }

  const name = requireNonEmptyString(options.name, 'Event name');
  const id = uniqueId(store.events);
  const event = { id, name, tiers: new Map() };
  store.events.set(id, event);
  return event;
}

export function addTier(store, eventId, options) {
  requireStore(store);
  requireNonEmptyString(eventId, 'Event id');
  const event = getEvent(store, eventId);

  if (!options || typeof options !== 'object' || Array.isArray(options)) {
    fail('Ticket tier details are required', 'VALIDATION');
  }

  const name = requireNonEmptyString(options.name, 'Ticket tier name');
  const { priceCents, capacity } = options;
  if (!Number.isSafeInteger(priceCents) || priceCents < 0) {
    fail('Price must be a non-negative whole number of cents', 'VALIDATION');
  }
  requirePositiveInteger(capacity, 'Capacity');

  const id = uniqueId(event.tiers);
  const tier = {
    id,
    eventId,
    name,
    priceCents,
    capacity,
    available: capacity,
    waitlist: new Queue(),
  };
  event.tiers.set(id, tier);
  return tier;
}

export function bookTickets(store, options) {
  requireStore(store);

  if (!options || typeof options !== 'object' || Array.isArray(options)) {
    fail('Booking details are required', 'VALIDATION');
  }

  const eventId = requireNonEmptyString(options.eventId, 'Event id');
  const tierId = requireNonEmptyString(options.tierId, 'Ticket tier id');
  const attendeeName = requireNonEmptyString(options.attendeeName, 'Attendee name');
  const { quantity } = options;

  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 10) {
    fail('A booking must contain between 1 and 10 tickets', 'VALIDATION');
  }

  const event = getEvent(store, eventId);
  const tier = getTier(event, tierId);
  if (tier.available < quantity) {
    fail('Not enough tickets are available', 'SOLD_OUT');
  }

  const totalCents = tier.priceCents * quantity;
  if (!Number.isSafeInteger(totalCents)) {
    fail('Booking total exceeds the supported cents range', 'VALIDATION');
  }

  const id = uniqueId(store.bookings);
  let reference = newReference();
  while (store.bookingsByReference.has(reference)) {
    reference = newReference();
  }

  const booking = {
    id,
    reference,
    eventId,
    tierId,
    attendeeName,
    quantity,
    unitPriceCents: tier.priceCents,
    totalCents,
    status: 'confirmed',
  };

  tier.available -= quantity;
  store.bookings.set(id, booking);
  store.bookingsByReference.set(reference, booking);
  return booking;
}

export function cancelBooking(store, bookingId) {
  requireStore(store);
  requireNonEmptyString(bookingId, 'Booking id');
  const booking = store.bookings.get(bookingId);
  if (!booking) {
    fail('Booking not found', 'NOT_FOUND');
  }
  if (booking.status === 'cancelled') {
    fail('Booking has already been cancelled', 'ALREADY_CANCELLED');
  }

  const event = getEvent(store, booking.eventId);
  const tier = getTier(event, booking.tierId);
  booking.status = 'cancelled';
  tier.available += booking.quantity;
  return booking;
}

export function findBookingByReference(store, reference) {
  requireStore(store);
  requireNonEmptyString(reference, 'Booking reference');
  const booking = store.bookingsByReference.get(reference);
  if (!booking) {
    fail('Booking not found', 'NOT_FOUND');
  }
  return booking;
}

export function joinWaitlist(store, options) {
  requireStore(store);

  if (!options || typeof options !== 'object' || Array.isArray(options)) {
    fail('Waitlist details are required', 'VALIDATION');
  }

  const eventId = requireNonEmptyString(options.eventId, 'Event id');
  const tierId = requireNonEmptyString(options.tierId, 'Ticket tier id');
  const attendeeName = requireNonEmptyString(options.attendeeName, 'Attendee name');
  const event = getEvent(store, eventId);
  const tier = getTier(event, tierId);

  if (tier.available > 0) {
    fail('Waitlist is only available when the tier is sold out', 'NOT_SOLD_OUT');
  }

  const entry = { id: newId(), eventId, tierId, attendeeName };
  tier.waitlist.enqueue(entry);
  return entry;
}