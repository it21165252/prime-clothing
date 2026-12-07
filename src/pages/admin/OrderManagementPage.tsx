import { useEffect, useMemo, useState } from 'react';
import { AdminSearchInput } from '../../components/admin/AdminSearchInput';
import { DarkSelect } from '../../components/admin/DarkSelect';
import { formatLKR } from '../../lib/format';
import { getErrorMessage } from '../../lib/errorMessage';
import { toast } from 'sonner';
import { adminApi, type AdminOrder } from '../../services/admin';
import type { OrderStatus } from '../../services';
import { whatsappToCustomer } from '../../config/contact';
import { openInvoice } from '../../lib/invoice';
import { WhatsAppIcon } from '../../components/Icons';

const STATUS: OrderStatus[] = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};
const STATUS_STYLE: Record<OrderStatus, string> = {
  pending: '!border-amber-500/50 !bg-[#2a2210] !text-amber-300',
  confirmed: '!border-blue-500/50 !bg-[#111c33] !text-blue-300',
  shipped: '!border-cyan-500/50 !bg-[#0e2529] !text-cyan-300',
  delivered: '!border-emerald-500/50 !bg-[#0f2a1f] !text-emerald-300',
  cancelled: '!border-neutral-500/50 !bg-[#222] !text-neutral-300',
};

/** Customer phone as a WhatsApp link with the order number in the message (plain text if not a mobile). */
function CustomerPhone({ order, className = '' }: { order: AdminOrder; className?: string }) {
  const phone = order.shipping.phone;
  if (!phone) return null;
  const firstName = order.shipping.fullName.split(' ')[0] || 'there';
  const href = whatsappToCustomer(phone, `Hi ${firstName}, this is Prime Clothing about your order #${order.orderNumber}.`);
  if (!href) return <span className={`text-white/55 ${className}`}>{phone}</span>;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title="Chat on WhatsApp"
      onClick={(e) => e.stopPropagation()}
      className={`inline-flex items-center gap-1.5 text-[#25D366] hover:underline ${className}`}
    >
      <WhatsAppIcon size={14} />
      {phone}
    </a>
  );
}

export default function OrderManagementPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [active, setActive] = useState<AdminOrder | null>(null);
  const [loaded, setLoaded] = useState(false);

  const refresh = () =>
    adminApi
      .listOrders('all')
      .then(setOrders)
      .catch((e) => toast.error(getErrorMessage(e)))
      .finally(() => setLoaded(true));

  useEffect(() => {
    void refresh();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      const matchesStatus = statusFilter === 'all' || o.status === statusFilter;
      const haystack = [o.orderNumber, o.shipping.fullName, o.shipping.email, o.email, o.shipping.phone].join(' ').toLowerCase();
      return matchesStatus && (!q || haystack.includes(q));
    });
  }, [orders, query, statusFilter]);

  const downloadInvoice = (order: AdminOrder) => {
    if (!openInvoice(order)) toast.error('Allow pop-ups for this site to download the invoice.');
  };

  const updateStatus = async (id: string, status: OrderStatus) => {
    try {
      await adminApi.updateOrderStatus(id, status);
      setOrders((curr) => curr.map((order) => (order.id === id ? { ...order, status } : order)));
      setActive((curr) => (curr && curr.id === id ? { ...curr, status } : curr));
      toast.success('Order status updated');
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  return (
    <div>
      <div>
        <h1 className="font-display text-5xl font-extrabold">Order Management</h1>
        <p className="mt-2 text-sm text-white/55">Track and update order status in one place.</p>
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-[1fr_auto]">
        <AdminSearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by order, customer, email, phone" />
        <DarkSelect value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)} className="min-w-[180px]">
          <option value="all">All statuses</option>
          {STATUS.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </DarkSelect>
      </div>

      <div className="mt-6 overflow-auto rounded-xl border border-white/10 bg-white/5">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="bg-white/5 text-left text-xs uppercase tracking-wider text-white/45">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((order) => (
              <tr key={order.id} className="border-t border-white/10">
                <td className="px-4 py-3 font-mono text-red-400">#{order.orderNumber}</td>
                <td className="px-4 py-3">
                  <p className="font-medium text-white/85">{order.shipping.fullName}</p>
                  <p className="text-xs text-white/45">{order.shipping.email || order.email}</p>
                  <CustomerPhone order={order} className="mt-0.5 text-xs" />
                </td>
                <td className="px-4 py-3 text-white/85">{formatLKR(order.total)}</td>
                <td className="px-4 py-3 text-white/55">{order.paymentMethod.replace('_', ' ')}</td>
                <td className="px-4 py-3">
                  <DarkSelect
                    value={order.status}
                    onChange={(e) => void updateStatus(order.id, e.target.value as OrderStatus)}
                    className={`h-9 ${STATUS_STYLE[order.status]}`}
                  >
                    {STATUS.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABEL[s]}
                      </option>
                    ))}
                  </DarkSelect>
                </td>
                <td className="px-4 py-3 text-white/55">{new Date(order.createdAt).toLocaleDateString('en-LK')}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-4">
                    <button type="button" className="text-red-400 hover:underline" onClick={() => setActive(order)}>
                      View
                    </button>
                    <button type="button" className="text-white/70 hover:text-white hover:underline" onClick={() => downloadInvoice(order)}>
                      Invoice
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {loaded && filtered.length === 0 && <p className="px-4 py-6 text-sm text-white/50">No orders match your filters.</p>}
      </div>

      {active && (
        <div className="fixed inset-0 z-50 bg-black/70 p-4" onClick={() => setActive(null)}>
          <div className="mx-auto mt-10 max-w-2xl rounded-xl border border-white/10 bg-[#141414] p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs uppercase tracking-wider text-white/45">Order #{active.orderNumber}</p>
                <h2 className="mt-1 text-xl font-semibold text-white/90">{active.shipping.fullName}</h2>
              </div>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  className="rounded-md border border-white/15 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-white/85 hover:bg-white/10"
                  onClick={() => downloadInvoice(active)}
                >
                  Download invoice
                </button>
                <button type="button" className="text-white/60 hover:text-white" onClick={() => setActive(null)}>
                  Close
                </button>
              </div>
            </div>

            <div className="mt-5 grid gap-5 md:grid-cols-2">
              <div className="space-y-2 text-sm text-white/75">
                <p>{active.shipping.email || active.email}</p>
                <p>
                  <CustomerPhone order={active} />
                </p>
                <p>
                  {active.shipping.addressLine1}, {active.shipping.city}, {active.shipping.district}
                </p>
                {active.notes && <p className="text-white/55">Note: {active.notes}</p>}
              </div>
              <div>
                <p className="label !text-[0.6rem] text-white/45">Status</p>
                <DarkSelect
                  value={active.status}
                  onChange={(e) => void updateStatus(active.id, e.target.value as OrderStatus)}
                  className={`mt-2 w-full ${STATUS_STYLE[active.status]}`}
                >
                  {STATUS.map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABEL[s]}
                    </option>
                  ))}
                </DarkSelect>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              {active.lines.map((line) => (
                <div key={`${line.productId}-${line.size}-${line.colour}`} className="flex items-center gap-3 rounded-lg border border-white/10 bg-black/25 p-2">
                  <img src={line.image} alt={line.name} className="h-16 w-14 object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-white/90">{line.name}</p>
                    <p className="text-xs text-white/50">
                      {line.colour} / {line.size} / Qty {line.quantity}
                    </p>
                  </div>
                  <p className="text-sm text-white/80">{formatLKR(line.unitPrice * line.quantity)}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex justify-between text-sm text-white/70">
              <span>Delivery</span>
              <span>{formatLKR(active.deliveryFee)}</span>
            </div>
            <div className="mt-1 flex justify-between text-sm font-semibold text-white/90">
              <span>Total</span>
              <span>{formatLKR(active.total)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
