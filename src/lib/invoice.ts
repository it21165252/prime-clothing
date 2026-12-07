import type { Order } from '../services/types';
import { formatLKR } from './format';
import { WHATSAPP_DISPLAY } from '../config/contact';

const PAYMENT_LABEL: Record<Order['paymentMethod'], string> = {
  cod: 'Cash on delivery',
  bank_transfer: 'Bank transfer',
  card: 'Card',
};

const esc = (s: string | number | null | undefined) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Printable A4 invoice for an order (self-contained HTML). */
export function invoiceHtml(order: Order): string {
  const s = order.shipping;
  const date = new Date(order.createdAt).toLocaleDateString('en-LK', { day: 'numeric', month: 'long', year: 'numeric' });
  const rows = order.lines
    .map(
      (l) => `<tr>
        <td><strong>${esc(l.name)}</strong><br><span class="muted">${esc(l.colour)} / ${esc(l.size)}</span></td>
        <td class="num">${esc(l.quantity)}</td>
        <td class="num">${esc(formatLKR(l.unitPrice))}</td>
        <td class="num">${esc(formatLKR(l.unitPrice * l.quantity))}</td>
      </tr>`,
    )
    .join('');
  const address = [s.addressLine1, s.addressLine2, `${s.city}, ${s.district}${s.postalCode ? ` ${s.postalCode}` : ''}`].filter(Boolean).map(esc).join('<br>');

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<title>Invoice ${esc(order.orderNumber)} | Prime Clothing</title>
<style>
  @page { size: A4; margin: 16mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font: 13px/1.5 Inter, system-ui, -apple-system, Segoe UI, sans-serif; color: #0a0a0a; background: #fff; }
  .page { max-width: 780px; margin: 0 auto; padding: 32px 24px; }
  header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #0a0a0a; padding-bottom: 16px; }
  .brand { font-weight: 900; font-size: 26px; letter-spacing: .02em; }
  .brand span { color: #e10600; }
  h1 { margin: 0; font-size: 26px; letter-spacing: .12em; text-transform: uppercase; text-align: right; }
  .muted { color: #666; }
  .meta { text-align: right; margin-top: 6px; }
  .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin: 24px 0; }
  .label { font-size: 10px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: #666; margin-bottom: 6px; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: left; font-size: 10px; letter-spacing: .14em; text-transform: uppercase; color: #666; border-bottom: 1px solid #0a0a0a; padding: 8px 6px; }
  td { border-bottom: 1px solid #e5e5e5; padding: 10px 6px; vertical-align: top; }
  .num { text-align: right; white-space: nowrap; }
  .totals { margin-left: auto; width: 280px; margin-top: 16px; }
  .totals div { display: flex; justify-content: space-between; padding: 4px 0; }
  .totals .grand { border-top: 2px solid #0a0a0a; margin-top: 6px; padding-top: 8px; font-weight: 800; font-size: 16px; }
  footer { margin-top: 40px; border-top: 1px solid #e5e5e5; padding-top: 12px; font-size: 11px; color: #666; }
  .actions { text-align: center; margin: 24px 0 0; }
  .actions button { font: inherit; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; background: #0a0a0a; color: #fff; border: 0; padding: 12px 22px; cursor: pointer; }
  @media print { .actions { display: none; } .page { padding: 0; } }
</style></head>
<body><div class="page">
  <header>
    <div><div class="brand">PRIME <span>CLOTHING</span></div><div class="muted">Prime Clothing (Pvt) Ltd. A Prime Racing company.</div></div>
    <div><h1>Invoice</h1><div class="meta"><strong>#${esc(order.orderNumber)}</strong><br><span class="muted">${esc(date)}</span></div></div>
  </header>
  <div class="cols">
    <div><div class="label">Bill to</div><strong>${esc(s.fullName)}</strong><br>${address}<br>${esc(s.phone)}<br>${esc(s.email)}</div>
    <div><div class="label">Payment</div>${esc(PAYMENT_LABEL[order.paymentMethod])}<br><span class="muted">Status: ${esc(order.status)}</span>${
      order.notes ? `<div class="label" style="margin-top:12px">Notes</div>${esc(order.notes)}` : ''
    }</div>
  </div>
  <table>
    <thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Unit price</th><th class="num">Amount</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="totals">
    <div><span class="muted">Subtotal</span><span>${esc(formatLKR(order.subtotal))}</span></div>
    <div><span class="muted">Delivery</span><span>${order.deliveryFee === 0 ? 'Free' : esc(formatLKR(order.deliveryFee))}</span></div>
    <div class="grand"><span>Total</span><span>${esc(formatLKR(order.total))}</span></div>
  </div>
  <footer>Thank you for riding with Prime Clothing. Questions? WhatsApp us on ${esc(WHATSAPP_DISPLAY)}</footer>
  <div class="actions"><button onclick="window.print()">Download PDF</button></div>
</div>
<script>window.addEventListener('load', function () { setTimeout(function () { window.print(); }, 300); });</script>
</body></html>`;
}

/**
 * Open the invoice in a new tab and bring up the print dialog, where "Save as PDF"
 * downloads it. Must be called from a click so the browser allows the new tab.
 */
export function openInvoice(order: Order): boolean {
  const win = window.open('', '_blank');
  if (!win) return false;
  win.document.open();
  win.document.write(invoiceHtml(order));
  win.document.close();
  return true;
}
