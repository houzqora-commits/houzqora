// The three weekly viewing slots, with the actual upcoming date
// attached, so the user and the agent agree on which day it is.
// Each slot is the next occurrence of its weekday and time: today
// if that time is still ahead, otherwise next week. The label is
// the value stored on the booking, so both places that offer slots
// (checkout and Bookings) must use this one list.
const SLOT_DEFS = [
  { weekday: 4, hour: 10, minute: 0 },
  { weekday: 5, hour: 14, minute: 30 },
  { weekday: 6, hour: 11, minute: 0 },
];

export function viewingSlots(now = new Date()): string[] {
  return SLOT_DEFS.map(({ weekday, hour, minute }) => {
    const date = new Date(now);
    const add = (weekday - now.getDay() + 7) % 7;
    date.setDate(now.getDate() + add);
    date.setHours(hour, minute, 0, 0);
    if (date.getTime() <= now.getTime()) date.setDate(date.getDate() + 7);
    const day = date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    const time = date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    return `${day} ${time}`;
  });
}
