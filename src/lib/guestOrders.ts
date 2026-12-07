/**
 * Guest orders placed on this device. After the shopper signs up or signs in, these are
 * attached to their account (pc_claim_orders checks the order email matches the account).
 */
const KEY = 'pc-guest-orders';
const MAX = 20;

export function rememberedGuestOrders(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function rememberGuestOrder(orderId: string) {
  try {
    const ids = [orderId, ...rememberedGuestOrders().filter((x) => x !== orderId)].slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    // Storage blocked (private mode): the order can still be saved from its confirmation page.
  }
}

export function forgetGuestOrders() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
