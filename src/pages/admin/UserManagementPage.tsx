import { useEffect, useMemo, useState } from 'react';
import { AdminSearchInput } from '../../components/admin/AdminSearchInput';
import { toast } from 'sonner';
import { authService, isDemoBackend, orderService, type Customer, type Order } from '../../services';

export default function UserManagementPage() {
  const [users, setUsers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState<Customer | null>(null);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [deleting, setDeleting] = useState<Customer | null>(null);

  useEffect(() => {
    authService.listCustomers().then(setUsers);
    orderService.listAllOrders().then(setOrders);
  }, []);

  const orderCountByUser = useMemo(() => {
    const map = new Map<string, number>();
    for (const order of orders) {
      if (!order.customerId) continue;
      map.set(order.customerId, (map.get(order.customerId) ?? 0) + 1);
    }
    return map;
  }, [orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((user) => {
      if (!q) return true;
      return [user.fullName, user.email, user.phone ?? ''].join(' ').toLowerCase().includes(q);
    });
  }, [users, query]);

  const activeOrders = useMemo(
    () => (active ? orders.filter((o) => o.customerId === active.id) : []),
    [active, orders]
  );

  const refreshUsers = () => authService.listCustomers().then(setUsers);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-5xl font-extrabold">User Management</h1>
          <p className="mt-2 text-sm text-white/55">View customer profiles and order history.</p>
        </div>
        <button type="button" onClick={() => setShowAdd(true)} className="btn btn-red !h-11">
          Add user
        </button>
      </div>

      <div className="mt-6">
        <AdminSearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, email or phone" />
      </div>

      <div className="mt-6 overflow-auto rounded-xl border border-white/10 bg-white/5">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="bg-white/5 text-left text-xs uppercase tracking-wider text-white/45">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3">Orders</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((user) => (
              <tr key={user.id} className="border-t border-white/10">
                <td className="px-4 py-3 text-white/85">{user.fullName}</td>
                <td className="px-4 py-3 text-white/65">{user.email}</td>
                <td className="px-4 py-3 text-white/65">{user.phone || '-'}</td>
                <td className="px-4 py-3 text-white/55">{new Date(user.createdAt).toLocaleDateString('en-LK')}</td>
                <td className="px-4 py-3 text-white/85">{orderCountByUser.get(user.id) ?? 0}</td>
                <td className="px-4 py-3 flex items-center gap-3">
                  <button type="button" className="text-red-400 hover:underline" onClick={() => setActive(user)}>
                    View
                  </button>
                  <button type="button" className="text-blue-300 hover:underline" onClick={() => setEditing(user)}>
                    Edit
                  </button>
                  <button type="button" className="text-rose-300 hover:underline" onClick={() => setDeleting(user)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <p className="px-4 py-6 text-sm text-white/50">No users match your search.</p>}
      </div>

      {active && (
        <div className="fixed inset-0 z-50 bg-black/70 p-4" onClick={() => setActive(null)}>
          <div className="mx-auto mt-12 max-w-2xl rounded-xl border border-white/10 bg-[#141414] p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs uppercase tracking-wider text-white/45">Customer</p>
                <h2 className="mt-1 text-xl font-semibold text-white/90">{active.fullName}</h2>
              </div>
              <button type="button" className="text-white/60 hover:text-white" onClick={() => setActive(null)}>
                Close
              </button>
            </div>

            <div className="mt-4 grid gap-2 text-sm text-white/75">
              <p>Email: {active.email}</p>
              <p>Phone: {active.phone || '-'}</p>
              <p>Joined: {new Date(active.createdAt).toLocaleString('en-LK')}</p>
            </div>

            <div className="mt-6">
              <p className="label !text-[0.6rem] text-white/45">Orders</p>
              <div className="mt-2 space-y-2">
                {activeOrders.map((order) => (
                  <div key={order.id} className="rounded-lg border border-white/10 bg-black/25 px-3 py-2 text-sm">
                    <p className="text-white/85">#{order.orderNumber}</p>
                    <p className="text-xs text-white/55">
                      {order.status} / {new Date(order.createdAt).toLocaleDateString('en-LK')}
                    </p>
                  </div>
                ))}
                {activeOrders.length === 0 && <p className="text-sm text-white/45">No orders placed yet.</p>}
              </div>
            </div>
          </div>
        </div>
      )}

      {showAdd && (
        <UserFormModal
          title="Add user"
          submitLabel="Create user"
          onClose={() => setShowAdd(false)}
          onSubmit={async (form) => {
            const { error } = await authService.createCustomer(form);
            if (error) return error;
            await refreshUsers();
            setShowAdd(false);
            return null;
          }}
        />
      )}

      {editing && (
        <UserFormModal
          title="Edit user"
          submitLabel="Save changes"
          initial={{ fullName: editing.fullName, email: editing.email, phone: editing.phone ?? '' }}
          onClose={() => setEditing(null)}
          onSubmit={async (form) => {
            const currentEmail = editing.email.toLowerCase();
            const nextEmail = form.email.trim().toLowerCase();
            if (nextEmail !== currentEmail) return 'Email cannot be changed in edit mode.';
            const { error } = await authService.updateProfile(editing.id, { fullName: form.fullName, phone: form.phone.trim() });
            if (error) return error;
            await refreshUsers();
            setEditing(null);
            return null;
          }}
        />
      )}

      {deleting && (
        <ConfirmDeleteModal
          title="Delete user"
          message={
            isDemoBackend
              ? `Delete ${deleting.fullName}? This removes only the demo customer record.`
              : `Delete ${deleting.fullName}? Their account is removed permanently. Past orders are kept.`
          }
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            const ok = await authService.deleteCustomer(deleting.id);
            if (!ok) {
              toast.error('Could not delete this user.');
              return;
            }
            await refreshUsers();
            setDeleting(null);
            if (active?.id === deleting.id) setActive(null);
          }}
        />
      )}
    </div>
  );
}

function UserFormModal({
  title,
  submitLabel,
  initial,
  onClose,
  onSubmit,
}: {
  title: string;
  submitLabel: string;
  initial?: { fullName: string; email: string; phone: string };
  onClose: () => void;
  onSubmit: (form: { fullName: string; email: string; phone: string }) => Promise<string | null>;
}) {
  const [form, setForm] = useState({ fullName: initial?.fullName ?? '', email: initial?.email ?? '', phone: initial?.phone ?? '' });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <div className="fixed inset-0 z-50 bg-black/70 p-4" onClick={onClose}>
      <form
        className="mx-auto mt-10 max-w-xl rounded-xl border border-white/10 bg-[#141414] p-5"
        onClick={(e) => e.stopPropagation()}
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const err = await onSubmit({ fullName: form.fullName.trim(), email: form.email.trim(), phone: form.phone.trim() });
          setBusy(false);
          setError(err);
        }}
      >
        <h2 className="text-xl font-semibold text-white/90">{title}</h2>
        <div className="mt-4 grid gap-3">
          <Field label="Full name" value={form.fullName} onChange={(v) => setForm((f) => ({ ...f, fullName: v }))} />
          <Field label="Email" value={form.email} onChange={(v) => setForm((f) => ({ ...f, email: v }))} type="email" />
          <Field label="Phone" value={form.phone} onChange={(v) => setForm((f) => ({ ...f, phone: v }))} />
        </div>
        {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" className="btn btn-outline !h-10 !border-white/25 !text-white" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" disabled={busy} className="btn btn-red !h-10">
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
        value={value}
        onChange={(e) => onChange(e.target.value)}
        type={type}
        className="h-10 w-full rounded-lg border border-white/20 bg-[#141414] px-3 text-sm text-white outline-none focus:border-red-500"
      />
    </label>
  );
}
