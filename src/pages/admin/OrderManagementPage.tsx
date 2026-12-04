import { useEffect, useMemo, useState } from 'react';
import { AdminSearchInput } from '../../components/admin/AdminSearchInput';
import { DarkSelect } from '../../components/admin/DarkSelect';
import { formatLKR } from '../../lib/format';
import { toast } from 'sonner';
import { stockFor } from '../../data/products';
import { useProducts } from '../../contexts/ProductsContext';
import { orderService, type NewOrder, type Order, type OrderStatus, type PaymentMethod } from '../../services';

const STATUS: OrderStatus[] = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
const STATUS_STYLE: Record<OrderStatus, string> = {
  pending: '!border-amber-500/40 !bg-amber-500/15 !text-amber-300',
  confirmed: '!border-blue-500/40 !bg-blue-500/15 !text-blue-300',
  shipped: '!border-cyan-500/40 !bg-cyan-500/15 !text-cyan-300',
  delivered: '!border-emerald-500/40 !bg-emerald-500/15 !text-emerald-300',
  cancelled: '!border-neutral-500/40 !bg-neutral-500/15 !text-neutral-300',
};

export default function OrderManagementPage() {
  const { products: catalogue } = useProducts();
  const [orders, setOrders] = useState<Order[]>([]);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [active, setActive] = useState<Order | null>(null);
  const [editing, setEditing] = useState<Order | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [deleting, setDeleting] = useState<Order | null>(null);

  useEffect(() => {
    orderService.listAllOrders().then(setOrders);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      const matchesStatus = statusFilter === 'all' || o.status === statusFilter;
      const haystack = [o.orderNumber, o.shipping.fullName, o.shipping.email, o.shipping.phone].join(' ').toLowerCase();
      const matchesQuery = !q || haystack.includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [orders, query, statusFilter]);

  const updateStatus = async (id: string, status: OrderStatus) => {
    const updated = await orderService.updateOrderStatus(id, status);
    if (!updated) return;
    setOrders((curr) => curr.map((order) => (order.id === id ? updated : order)));
    setActive((curr) => (curr && curr.id === id ? updated : curr));
  };
  const refreshOrders = () => orderService.listAllOrders().then(setOrders);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-5xl font-extrabold">Order Management</h1>
          <p className="mt-2 text-sm text-white/55">Track and update order status in one place.</p>
        </div>
        <button type="button" onClick={() => setShowAdd(true)} className="btn btn-red !h-11">
          Add order
        </button>
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-[1fr_auto]">
        <AdminSearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by order, customer, email, phone" />
        <DarkSelect value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)} className="min-w-[180px]">
          <option value="all">All statuses</option>
          {STATUS.map((s) => (
            <option key={s} value={s}>
              {s}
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
                  <p className="text-xs text-white/45">{order.shipping.email}</p>
                </td>
                <td className="px-4 py-3 text-white/85">{formatLKR(order.total)}</td>
                <td className="px-4 py-3 text-white/55">{order.paymentMethod.replace('_', ' ')}</td>
                <td className="px-4 py-3">
                  <DarkSelect
                    value={order.status}
                    onChange={(e) => updateStatus(order.id, e.target.value as OrderStatus)}
                    className={`h-9 ${STATUS_STYLE[order.status]}`}
                  >
                    {STATUS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </DarkSelect>
                </td>
                <td className="px-4 py-3 text-white/55">{new Date(order.createdAt).toLocaleDateString('en-LK')}</td>
                <td className="px-4 py-3 flex items-center gap-3">
                  <button type="button" className="text-red-400 hover:underline" onClick={() => setActive(order)}>
                    View
                  </button>
                  <button type="button" className="text-blue-300 hover:underline" onClick={() => setEditing(order)}>
                    Edit
                  </button>
                  <button type="button" className="text-rose-300 hover:underline" onClick={() => setDeleting(order)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <p className="px-4 py-6 text-sm text-white/50">No orders match your filters.</p>}
      </div>

      {active && (
        <div className="fixed inset-0 z-50 bg-black/70 p-4" onClick={() => setActive(null)}>
          <div className="mx-auto mt-10 max-w-2xl rounded-xl border border-white/10 bg-[#141414] p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs uppercase tracking-wider text-white/45">Order #{active.orderNumber}</p>
                <h2 className="mt-1 text-xl font-semibold text-white/90">{active.shipping.fullName}</h2>
              </div>
              <button type="button" className="text-white/60 hover:text-white" onClick={() => setActive(null)}>
                Close
              </button>
            </div>

            <div className="mt-5 grid gap-5 md:grid-cols-2">
              <div className="space-y-2 text-sm text-white/75">
                <p>{active.shipping.email}</p>
                <p>{active.shipping.phone}</p>
                <p>
                  {active.shipping.addressLine1}, {active.shipping.city}, {active.shipping.district}
                </p>
                {active.notes && <p className="text-white/55">Note: {active.notes}</p>}
              </div>
              <div>
                <p className="label !text-[0.6rem] text-white/45">Status</p>
                <DarkSelect
                  value={active.status}
                  onChange={(e) => updateStatus(active.id, e.target.value as OrderStatus)}
                  className={`mt-2 w-full ${STATUS_STYLE[active.status]}`}
                >
                  {STATUS.map((s) => (
                    <option key={s} value={s}>
                      {s}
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
          </div>
        </div>
      )}

      {showAdd && (
        <OrderFormModal
          title="Add order"
          submitLabel="Create order"
          onClose={() => setShowAdd(false)}
          onSubmit={async (form) => {
            // The order form captures a single total, so the order holds one line for a catalogue product
            // (first one with a size in stock) priced at that total.
            const seedProduct = catalogue.find((p) => p.sizes.some((s) => stockFor(p, s) > 0));
            if (!seedProduct) {
              toast.error('Add a product with an in-stock size before creating orders.');
              return;
            }
            const seedSize = seedProduct.sizes.find((s) => stockFor(seedProduct, s) > 0) ?? seedProduct.sizes[0];
            const payload: NewOrder = {
              customerId: null,
              lines: [
                {
                  productId: seedProduct.id,
                  slug: seedProduct.slug,
                  name: seedProduct.name,
                  image: seedProduct.images[0],
                  colour: seedProduct.colours[0]?.name ?? 'Black',
                  size: seedSize,
                  unitPrice: form.total,
                  quantity: 1,
                },
              ],
              subtotal: form.total,
              deliveryFee: 0,
              total: form.total,
              shipping: {
                fullName: form.fullName,
                email: form.email,
                phone: form.phone,
                addressLine1: form.addressLine1,
                city: form.city,
                district: form.district,
              },
              paymentMethod: form.paymentMethod,
              notes: form.notes,
            };
            try {
              await orderService.createOrder(payload);
              await refreshOrders();
              setShowAdd(false);
            } catch (err) {
              toast.error(err instanceof Error ? err.message : 'Could not create the order.');
            }
          }}
        />
      )}

      {editing && (
        <OrderFormModal
          title={`Edit order #${editing.orderNumber}`}
          submitLabel="Save changes"
          initial={{
            fullName: editing.shipping.fullName,
            email: editing.shipping.email,
            phone: editing.shipping.phone,
            addressLine1: editing.shipping.addressLine1,
            city: editing.shipping.city,
            district: editing.shipping.district,
            notes: editing.notes ?? '',
            paymentMethod: editing.paymentMethod,
            total: editing.total,
          }}
          onClose={() => setEditing(null)}
          onSubmit={async (form) => {
            const updated = await orderService.updateOrder(editing.id, {
              shipping: {
                ...editing.shipping,
                fullName: form.fullName,
                email: form.email,
                phone: form.phone,
                addressLine1: form.addressLine1,
                city: form.city,
                district: form.district,
              },
              paymentMethod: form.paymentMethod,
              notes: form.notes,
            });
            if (!updated) {
              toast.error('Could not save the order.');
              return;
            }
            await refreshOrders();
            setEditing(null);
          }}
        />
      )}

      {deleting && (
        <ConfirmDeleteModal
          title="Delete order"
          message={`Delete order #${deleting.orderNumber}? This cannot be undone.`}
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            const ok = await orderService.deleteOrder(deleting.id);
            if (!ok) {
              toast.error('Could not delete the order.');
              return;
            }
            await refreshOrders();
            if (active?.id === deleting.id) setActive(null);
            setDeleting(null);
          }}
        />
      )}
    </div>
  );
}

function OrderFormModal({
  title,
  submitLabel,
  initial,
  onClose,
  onSubmit,
}: {
  title: string;
  submitLabel: string;
  initial?: {
    fullName: string;
    email: string;
    phone: string;
    addressLine1: string;
    city: string;
    district: string;
    notes: string;
    paymentMethod: PaymentMethod;
    total: number;
  };
  onClose: () => void;
  onSubmit: (form: {
    fullName: string;
    email: string;
    phone: string;
    addressLine1: string;
    city: string;
    district: string;
    notes: string;
    paymentMethod: PaymentMethod;
    total: number;
  }) => Promise<void>;
}) {
  const [form, setForm] = useState({
    fullName: initial?.fullName ?? '',
    email: initial?.email ?? '',
    phone: initial?.phone ?? '',
    addressLine1: initial?.addressLine1 ?? '',
    city: initial?.city ?? '',
    district: initial?.district ?? 'Colombo',
    notes: initial?.notes ?? '',
    paymentMethod: initial?.paymentMethod ?? 'bank_transfer',
    total: initial?.total ?? 0,
  });
  const [busy, setBusy] = useState(false);

  return (
    <div className="fixed inset-0 z-50 bg-black/70 p-4" onClick={onClose}>
      <form
        className="mx-auto mt-6 max-w-2xl rounded-xl border border-white/10 bg-[#141414] p-5"
        onClick={(e) => e.stopPropagation()}
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          await onSubmit(form);
          setBusy(false);
        }}
      >
        <h2 className="text-xl font-semibold text-white/90">{title}</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <Field label="Full name" value={form.fullName} onChange={(v) => setForm((f) => ({ ...f, fullName: v }))} />
          <Field label="Email" value={form.email} onChange={(v) => setForm((f) => ({ ...f, email: v }))} type="email" />
          <Field label="Phone" value={form.phone} onChange={(v) => setForm((f) => ({ ...f, phone: v }))} />
          <Field label="Address" value={form.addressLine1} onChange={(v) => setForm((f) => ({ ...f, addressLine1: v }))} />
          <Field label="City" value={form.city} onChange={(v) => setForm((f) => ({ ...f, city: v }))} />
          <Field label="District" value={form.district} onChange={(v) => setForm((f) => ({ ...f, district: v }))} />
          <label className="block">
            <span className="mb-1 block text-xs uppercase tracking-wider text-white/45">Payment method</span>
            <DarkSelect
              className="w-full"
              value={form.paymentMethod}
              onChange={(e) => setForm((f) => ({ ...f, paymentMethod: e.target.value as PaymentMethod }))}
            >
              <option value="bank_transfer">bank transfer</option>
              <option value="whatsapp">whatsapp</option>
              <option value="card">card</option>
            </DarkSelect>
          </label>
          <Field
            label="Total (LKR)"
            value={String(form.total)}
            onChange={(v) => setForm((f) => ({ ...f, total: Number(v) || 0 }))}
            type="number"
          />
          <label className="block md:col-span-2">
            <span className="mb-1 block text-xs uppercase tracking-wider text-white/45">Notes</span>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              className="w-full rounded-lg border border-white/20 bg-[#141414] px-3 py-2 text-sm text-white outline-none focus:border-red-500"
            />
          </label>
        </div>
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" className="btn btn-outline !h-10 !border-white/25 !text-white" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-red !h-10" disabled={busy}>
            {busy ? 'Saving...' : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}

function ConfirmDeleteModal({
  title,
  message,
  onClose,
  onConfirm,
}: {
  title: string;
  message: string;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="fixed inset-0 z-50 bg-black/70 p-4" onClick={onClose}>
      <div className="mx-auto mt-16 max-w-md rounded-xl border border-white/10 bg-[#141414] p-5" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-semibold text-white/90">{title}</h3>
        <p className="mt-2 text-sm text-white/60">{message}</p>
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" className="btn btn-outline !h-10 !border-white/25 !text-white" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-red !h-10"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await onConfirm();
              setBusy(false);
            }}
          >
            {busy ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, type = 'text' }: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs uppercase tracking-wider text-white/45">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full rounded-lg border border-white/20 bg-[#141414] px-3 text-sm text-white outline-none focus:border-red-500"
      />
    </label>
  );
}
