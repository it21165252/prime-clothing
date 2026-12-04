import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { adminApi, type AdminOrder } from '../../services/admin';
import type { OrderStatus } from '../../services';
import { formatLKR } from '../../lib/format';
import { getErrorMessage } from '../../lib/errorMessage';

const STATUSES: OrderStatus[] = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
const STATUS_STYLE: Record<OrderStatus, string> = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-blue-100 text-blue-800',
  shipped: 'bg-ink text-white',
  delivered: 'bg-green-100 text-green-800',
  cancelled: 'bg-neutral-200 text-neutral-600',
};
const PAYMENT_LABEL: Record<string, string> = { cod: 'Cash on delivery', bank_transfer: 'Bank transfer', card: 'Card' };

export default function AdminOrdersPage() {
  const [filter, setFilter] = useState<OrderStatus | 'all'>('all');
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setOrders(await adminApi.listOrders(filter));
    } catch (e) {
      toast.error(getErrorMessage(e));
      setOrders([]);
    }
  }, [filter]);

  useEffect(() => {
    // Data fetch on mount / filter change; state is set after the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const setStatus = async (o: AdminOrder, status: OrderStatus) => {
    if (status === o.status) return;
    if (status === 'cancelled' && !window.confirm(`Cancel order #${o.orderNumber}? Stock goes back on the shelf.`)) return;
    setSaving(o.id);
    try {
      await adminApi.updateOrderStatus(o.id, status);
      toast.success(`Order #${o.orderNumber} is now ${status}`);
      await load();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setSaving(null);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {(['all', ...STATUSES] as const).map((s) => (
          <button
            key={s}
            onClick={() => { setOrders(null); setFilter(s); }}
            className={`label !text-[0.62rem] h-9 px-4 border ${filter === s ? 'bg-ink text-white border-ink' : 'border-neutral-300 hover:border-ink'}`}
          >
            {s}
          </button>
        ))}
      </div>

      {orders === null ? (
        <p className="label text-neutral-400 mt-8">Loading orders...</p>
      ) : orders.length === 0 ? (
        <div className="py-16 text-center border border-neutral-200 mt-6">
          <p className="font-display text-3xl font-bold">No orders</p>
          <p className="text-sm text-neutral-500 mt-2">{filter === 'all' ? 'Orders placed on the store show up here.' : `Nothing ${filter} right now.`}</p>
        </div>
      ) : (
        <div className="space-y-3 mt-6">
          {orders.map((o) => {
            const items = o.lines.reduce((n, l) => n + l.quantity, 0);
            const expanded = open === o.id;
            return (
              <div key={o.id} className="border border-neutral-200">
                <div className="flex flex-wrap items-center gap-4 p-4">
                  <button onClick={() => setOpen(expanded ? null : o.id)} className="text-left flex-1 min-w-56">
                    <p className="text-sm font-semibold">#{o.orderNumber} / {o.shipping.fullName}</p>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      {new Date(o.createdAt).toLocaleString('en-LK', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })} / {items} {items === 1 ? 'item' : 'items'} / {PAYMENT_LABEL[o.paymentMethod] ?? o.paymentMethod}
                      {o.customerId ? '' : ' / Guest'}
                    </p>
                  </button>
                  <span className={`label !text-[0.6rem] px-2.5 py-1 ${STATUS_STYLE[o.status]}`}>{o.status}</span>
                  <span className="text-sm font-semibold w-28 text-right">{formatLKR(o.total)}</span>
                  <select
                    className="input !h-10 !w-40"
                    value={o.status}
                    disabled={saving === o.id}
                    onChange={(e) => setStatus(o, e.target.value as OrderStatus)}
                    aria-label={`Status for order ${o.orderNumber}`}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <button onClick={() => setOpen(expanded ? null : o.id)} className="label underline underline-offset-4">{expanded ? 'Hide' : 'Details'}</button>
                </div>
                {expanded && (
                  <div className="grid md:grid-cols-[1.4fr_1fr] gap-6 border-t border-neutral-200 p-4 bg-mist/40">
                    <div className="space-y-3">
                      {o.lines.map((l, i) => (
                        <div key={i} className="flex gap-3 items-center">
                          {l.image ? <img src={l.image} alt="" className="w-12 aspect-[4/5] object-cover bg-mist" /> : <span className="w-12 aspect-[4/5] bg-mist" />}
                          <div className="flex-1 text-sm">
                            <p className="font-semibold">{l.name}</p>
                            <p className="text-xs text-neutral-500">{l.colour} / {l.size} / x{l.quantity}</p>
                          </div>
                          <p className="text-sm">{formatLKR(l.unitPrice * l.quantity)}</p>
                        </div>
                      ))}
                      <div className="text-sm border-t border-neutral-200 pt-3 space-y-1">
                        <p className="flex justify-between"><span>Subtotal</span><span>{formatLKR(o.subtotal)}</span></p>
                        <p className="flex justify-between"><span>Delivery</span><span>{o.deliveryFee ? formatLKR(o.deliveryFee) : 'Free'}</span></p>
                        <p className="flex justify-between font-semibold"><span>Total</span><span>{formatLKR(o.total)}</span></p>
                      </div>
                    </div>
                    <div className="text-sm space-y-1">
                      <p className="label !text-[0.62rem] text-neutral-500 mb-2">Deliver to</p>
                      <p className="font-semibold">{o.shipping.fullName}</p>
                      <p>{o.shipping.addressLine1}</p>
                      {o.shipping.addressLine2 && <p>{o.shipping.addressLine2}</p>}
                      <p>{o.shipping.city}{o.shipping.postalCode ? ` ${o.shipping.postalCode}` : ''}, {o.shipping.district}</p>
                      <p className="pt-2"><a href={`tel:${o.shipping.phone}`} className="underline">{o.shipping.phone}</a></p>
                      <p><a href={`mailto:${o.email}`} className="underline">{o.email}</a></p>
                      {o.notes && <p className="pt-2 text-neutral-600">Note: {o.notes}</p>}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
