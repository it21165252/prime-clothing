/**
 * Prime Clothing customer contact details. VITE_WHATSAPP_NUMBER (international, digits only,
 * e.g. 94759592882) overrides the built-in number.
 */
const DEFAULT_WHATSAPP_NUMBER = '94759592882';

export const WHATSAPP_NUMBER = (String(import.meta.env.VITE_WHATSAPP_NUMBER ?? '').replace(/\D/g, '') || DEFAULT_WHATSAPP_NUMBER);

/** Display form, e.g. "+94 75 959 2882". */
export const WHATSAPP_DISPLAY = `+${WHATSAPP_NUMBER.replace(/^(\d{2})(\d{2})(\d{3})(\d{4})$/, '$1 $2 $3 $4')}`;

/** Sri Lankan mobile (07X XXX XXXX, 7X..., +94 7X...) to WhatsApp's international digits (947XXXXXXXX), or null. */
export function toWhatsAppDigits(phone: string): string | null {
  const d = phone.replace(/\D/g, '');
  if (/^947\d{8}$/.test(d)) return d;
  if (/^07\d{8}$/.test(d)) return `94${d.slice(1)}`;
  if (/^7\d{8}$/.test(d)) return `94${d}`;
  return null;
}

/** Opens a WhatsApp chat with a customer's number, message filled in. Null if the number is not a valid mobile. */
export function whatsappToCustomer(phone: string, message?: string): string | null {
  const digits = toWhatsAppDigits(phone);
  return digits ? `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ''}` : null;
}

/** Opens a WhatsApp chat with Prime Clothing (app on phones, WhatsApp Web on desktop) with the message filled in. */
export function whatsappLink(message?: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
}
