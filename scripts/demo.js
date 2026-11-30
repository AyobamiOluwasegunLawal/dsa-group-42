import {
  addTier,
  bookTickets,
  cancelBooking,
  createEvent,
  createStore,
  findBookingByReference,
  joinWaitlist,
} from '../src/domain/inventory.js';

const store = createStore();
const event = createEvent(store, { name: 'Summer Sounds' });
const tier = addTier(store, event.id, {
  name: 'General admission',
  priceCents: 5000,
  capacity: 3,
});

const adaBooking = bookTickets(store, {
  eventId: event.id,
  tierId: tier.id,
  attendeeName: 'Ada',
  quantity: 2,
});
console.log(`Ada booked ${adaBooking.quantity} of ${tier.capacity} seats.`);

try {
  bookTickets(store, {
    eventId: event.id,
    tierId: tier.id,
    attendeeName: 'Bayo',
    quantity: 2,
  });
} catch (error) {
  if (error.code !== 'SOLD_OUT') {
    throw error;
  }
  console.log(`Bayo's request for 2 tickets was refused: ${error.code} (1 seat left).`);
}

bookTickets(store, {
  eventId: event.id,
  tierId: tier.id,
  attendeeName: 'Chidi',
  quantity: 1,
});
console.log('The event is sold out.');

joinWaitlist(store, { eventId: event.id, tierId: tier.id, attendeeName: 'Bayo' });
joinWaitlist(store, { eventId: event.id, tierId: tier.id, attendeeName: 'Dara' });
console.log('Bayo and Dara joined the waitlist.');

const foundBooking = findBookingByReference(store, adaBooking.reference);
console.log(`Found Ada's booking by reference ${foundBooking.reference}.`);

cancelBooking(store, adaBooking.id);
console.log(`Ada cancelled her booking. ${tier.available} seats are now available.`);
console.log(`Next in line: ${tier.waitlist.peek().attendeeName}.`);