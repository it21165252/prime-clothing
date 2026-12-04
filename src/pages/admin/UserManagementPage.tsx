import { useEffect, useMemo, useState } from 'react';
import { AdminSearchInput } from '../../components/admin/AdminSearchInput';
import { toast } from 'sonner';
import { getErrorMessage } from '../../lib/errorMessage';
import { useAuth } from '../../contexts/AuthContext';
import { adminApi, type AdminOrder, type AdminProfile } from '../../services/admin';

export default function UserManagementPage() {
  const { customer } = useAuth();
  const [users, setUsers] = useState<AdminProfile[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState<AdminProfile | null>(null);
  const [editing, setEditing] = useState<AdminProfile | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [creating, setCreating] = useState(false);

  const refresh = () =>
    Promise.all([adminApi.listProfiles(), adminApi.listOrders('all')])
      .then(([u, o]) => {
        setUsers(u);
        setOrders(o);
      })
      .catch((e) => toast.error(getErrorMessage(e)))
      .finally(() => setLoaded(true));

  useEffect(() => {
    void refresh();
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
      return [user.full_name, user.email ?? '', user.phone ?? ''].join(' ').toLowerCase().includes(q);
    });
  }, [users, query]);

  const activeOrders = useMemo(
    () => (active ? orders.filter((o) => o.customerId === active.user_id) : []),
    [active, orders]
  );

  const toggleAdmin = async (user: AdminProfile, next: boolean) => {
    try {
      await adminApi.setAdmin(user.user_id, next);
      setUsers((curr) => curr.map((u) => (u.user_id === user.user_id ? { ...u, is_admin: next } : u)));
      setActive((curr) => (curr && curr.user_id === user.user_id ? { ...curr, is_admin: next } : curr));
      toast.success(next ? 'Admin access granted' : 'Admin access removed');
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-5xl font-extrabold">User Management</h1>
          <p className="mt-2 text-sm text-white/55">Create users, view customer profiles and grant or revoke admin access.</p>
        </div>
        <button type="button" className="btn btn-red !h-10" onClick={() => setCreating(true)}>
          + Create user
        </button>
      </div>

      <div className="mt-6">
        <AdminSearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, email or phone" />
      </div>

      <div className="mt-6 overflow-auto rounded-xl border border-white/10 bg-white/5">
        <table className="w-full min-w-[920px] text-sm">
          <thead className="bg-white/5 text-left text-xs uppercase tracking-wider text-white/45">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3">Orders</th>
              <th className="px-4 py-3">Admin</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((user) => {
              const isSelf = customer?.id === user.user_id;
              return (
                <tr key={user.user_id} className="border-t border-white/10">
                  <td className="px-4 py-3 text-white/85">{user.full_name || '-'}</td>
                  <td className="px-4 py-3 text-white/65">{user.email || '-'}</td>
                  <td className="px-4 py-3 text-white/65">{user.phone || '-'}</td>
                  <td className="px-4 py-3 text-white/55">{new Date(user.created_at).toLocaleDateString('en-LK')}</td>
                  <td className="px-4 py-3 text-white/85">{orderCountByUser.get(user.user_id) ?? 0}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      disabled={isSelf && user.is_admin}
                      onClick={() => void toggleAdmin(user, !user.is_admin)}
                      className={`rounded border px-2 py-1 text-xs transition ${
                        user.is_admin
                          ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-300'
                          : 'border-white/20 bg-white/5 text-white/55'
                      } disabled:opacity-40`}
                    >
                      {user.is_admin ? 'Admin' : 'Customer'}
                    </button>
                  </td>
                  <td className="px-4 py-3 flex items-center gap-3">
                    <button type="button" className="text-red-400 hover:underline" onClick={() => setActive(user)}>
                      View
                    </button>
                    <button type="button" className="text-blue-300 hover:underline" onClick={() => setEditing(user)}>
                      Edit
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {loaded && filtered.length === 0 && <p className="px-4 py-6 text-sm text-white/50">No users match your search.</p>}
      </div>

      {active && (
        <div className="fixed inset-0 z-50 bg-black/70 p-4" onClick={() => setActive(null)}>
          <div className="mx-auto mt-12 max-w-2xl rounded-xl border border-white/10 bg-[#141414] p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs uppercase tracking-wider text-white/45">{active.is_admin ? 'Admin' : 'Customer'}</p>
                <h2 className="mt-1 text-xl font-semibold text-white/90">{active.full_name || active.email || 'User'}</h2>
              </div>
              <button type="button" className="text-white/60 hover:text-white" onClick={() => setActive(null)}>
                Close
              </button>
            </div>

            <div className="mt-4 grid gap-2 text-sm text-white/75">
              <p>Email: {active.email || '-'}</p>
              <p>Phone: {active.phone || '-'}</p>
              <p>Joined: {new Date(active.created_at).toLocaleString('en-LK')}</p>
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

      {creating && (
        <CreateUserModal
          onClose={() => setCreating(false)}
          onCreated={async (role, email) => {
            setCreating(false);
            await refresh();
            toast.success(role === 'admin' ? `Admin ${email} created` : `Customer ${email} created`);
          }}
        />
      )}

      {editing && (
        <UserFormModal
          title="Edit user"
          submitLabel="Save changes"
          initial={{ fullName: editing.full_name, phone: editing.phone ?? '' }}
          onClose={() => setEditing(null)}
          onSubmit={async (form) => {
            try {
              await adminApi.updateProfile(editing.user_id, { full_name: form.fullName, phone: form.phone.trim() || null });
              await refresh();
              setEditing(null);
              return null;
            } catch (e) {
              return getErrorMessage(e);
            }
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
  initial: { fullName: string; phone: string };
  onClose: () => void;
  onSubmit: (form: { fullName: string; phone: string }) => Promise<string | null>;
}) {
  const [form, setForm] = useState({ fullName: initial.fullName, phone: initial.phone });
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
          const err = await onSubmit({ fullName: form.fullName.trim(), phone: form.phone.trim() });
          setBusy(false);
          setError(err);
        }}
      >
        <h2 className="text-xl font-semibold text-white/90">{title}</h2>
        <div className="mt-4 grid gap-3">
          <Field label="Full name" value={form.fullName} onChange={(v) => setForm((f) => ({ ...f, fullName: v }))} />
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

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs uppercase tracking-wider text-white/45">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full rounded-lg border border-white/20 bg-[#141414] px-3 text-sm text-white outline-none focus:border-red-500"
      />
    </label>
  );
}

function generatePassword(length = 14): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

function CreateUserModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (role: 'customer' | 'admin', email: string) => Promise<void>;
}) {
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '' });
  const [role, setRole] = useState<'customer' | 'admin'>('customer');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const email = form.email.trim().toLowerCase();
    if (!form.fullName.trim()) return setError('Enter the user\'s name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Enter a valid email address.');
    if (form.password.length < 8) return setError('Password must be at least 8 characters.');
    setBusy(true);
    setError(null);
    try {
      await adminApi.createUser({
        email,
        password: form.password,
        fullName: form.fullName.trim(),
        phone: form.phone.trim() || null,
        role,
      });
      await onCreated(role, email);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 p-4" onClick={onClose}>
      <form
        className="mx-auto mt-10 max-w-xl rounded-xl border border-white/10 bg-[#141414] p-5"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <h2 className="text-xl font-semibold text-white/90">Create user</h2>
        <p className="mt-1 text-sm text-white/50">The account is ready to use right away. Share the password with the user.</p>
        <div className="mt-4 grid gap-3">
          <Field label="Full name" value={form.fullName} onChange={(v) => setForm((f) => ({ ...f, fullName: v }))} />
          <Field label="Email" value={form.email} onChange={(v) => setForm((f) => ({ ...f, email: v }))} />
          <Field label="Phone (optional)" value={form.phone} onChange={(v) => setForm((f) => ({ ...f, phone: v }))} />
          <label className="block">
            <span className="mb-1 block text-xs uppercase tracking-wider text-white/45">Password</span>
            <div className="flex gap-2">
              <input
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                autoComplete="new-password"
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                className="h-10 w-full rounded-lg border border-white/20 bg-[#141414] px-3 text-sm text-white outline-none focus:border-red-500"
              />
              <button
                type="button"
                className="h-10 shrink-0 rounded-lg border border-white/20 px-3 text-xs text-white/70 hover:text-white"
                onClick={() => setShowPassword((s) => !s)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
              <button
                type="button"
                className="h-10 shrink-0 rounded-lg border border-white/20 px-3 text-xs text-white/70 hover:text-white"
                onClick={() => {
                  setForm((f) => ({ ...f, password: generatePassword() }));
                  setShowPassword(true);
                }}
              >
                Generate
              </button>
            </div>
            <span className="mt-1 block text-xs text-white/40">At least 8 characters.</span>
          </label>
          <div>
            <span className="mb-1 block text-xs uppercase tracking-wider text-white/45">Role</span>
            <div className="grid grid-cols-2 gap-2">
              {(['customer', 'admin'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`rounded-lg border px-3 py-2 text-left text-sm transition ${
                    role === r
                      ? r === 'admin'
                        ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-200'
                        : 'border-red-500/60 bg-red-500/10 text-white'
                      : 'border-white/15 bg-white/5 text-white/60 hover:text-white'
                  }`}
                >
                  <span className="block font-semibold">{r === 'admin' ? 'Admin' : 'Customer'}</span>
                  <span className="block text-xs opacity-70">
                    {r === 'admin' ? 'Full access to this admin panel' : 'Can shop and see their orders'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
        {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" className="btn btn-outline !h-10 !border-white/25 !text-white" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" disabled={busy} className="btn btn-red !h-10">
            {busy ? 'Creating...' : 'Create user'}
          </button>
        </div>
      </form>
    </div>
  );
}
