import type { OrderStatus } from '../services/types';

/** Customer-facing tracking steps, in order. */
export const TRACK_STEPS = [
  { title: 'Placed', text: 'We have your order.' },
  { title: 'Confirmed', text: 'Checked and being packed at the Prime Clothing studio.' },
  { title: 'Shipped', text: 'With our courier. Island-wide delivery in 2 to 4 working days.' },
  { title: 'Delivered', text: 'Enjoy the ride.' },
] as const;

/** How many tracking steps are complete for a status (cancelled orders show none). */
export const STEPS_DONE: Record<OrderStatus, number> = { pending: 1, confirmed: 2, shipped: 3, delivered: 4, cancelled: 0 };

/** Short headline for an order's current status. */
export const STATUS_HEADLINE: Record<OrderStatus, string> = {
  pending: 'Order received',
  confirmed: 'Order confirmed',
  shipped: 'On its way',
  delivered: 'Delivered',
  cancelled: 'Order cancelled',
};

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'Placed',
  confirmed: 'Confirmed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};
