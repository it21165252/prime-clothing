import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { formatLKR } from '../../lib/format';
import { getErrorMessage } from '../../lib/errorMessage';
import { adminApi, type AdminOrder, type AdminProduct, type AdminProfile } from '../../services/admin';

export default function DashboardPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [customers, setCustomers] = useState<AdminProfile[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([adminApi.listOrders('all'), adminApi.listProducts(), adminApi.listProfiles()])
      .then(([o, p, c]) => {
        if (!active) return;
        setOrders(o);
        setProducts(p);
        setCustomers(c);
      })
      .catch((e) => toast.error(getErrorMessage(e)))
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const pendingOrders = useMemo(() => orders.filter((o) => o.status === 'pending').length, [orders]);
  const oosRows = useMemo(
    () =>
      products.flatMap((product) =>
        (product.variants ?? [])
          .filter((v) => !v.is_available)
          .map((v) => ({ product: product.name, size: v.size }))
      ),
    [products]
  );

  return (
    <div>
      <h1 className="font-display text-5xl font-extrabold">Dashboard</h1>
      <p className="mt-2 text-sm text-white/55">Quick view of orders, users and size availability.</p>

      <section className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total orders" value={loaded ? String(orders.length) : '...'} />
        <StatCard label="Pending orders" value={loaded ? String(pendingOrders) : '...'} />
        <StatCard label="Customers" value={loaded ? String(customers.length) : '...'} />
        <StatCard label="Unavailable sizes" value={loaded ? String(oosRows.length) : '...'} />
      </section>

      <section className="mt-8 grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-white/5 p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white/90">Recent orders</h2>
            <Link to="/admin/orders" className="text-sm text-red-400 hover:underline">
              Open orders
            </Link>
          </div>
          <div className="space-y-3">
            {orders.slice(0, 5).map((order) => (
              <div key={order.id} className="rounded-lg border border-white/10 bg-black/20 p-3">
                <div className="flex items-center justify-between text-sm">
                  <p className="font-medium text-white/85">#{order.orderNumber}</p>
                  <p className="text-white/60">{new Date(order.createdAt).toLocaleDateString('en-LK')}</p>
                </div>
                <div className="mt-1 flex items-center justify-between text-xs">
                  <p className="text-white/55">{order.shipping.fullName}</p>
                  <p className="text-white/80">{formatLKR(order.total)}</p>
                </div>
              </div>
            ))}
            {loaded && orders.length === 0 && <p className="text-sm text-white/45">No orders yet.</p>}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/5 p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white/90">Unavailable sizes</h2>
            <Link to="/admin/products" className="text-sm text-red-400 hover:underline">
              Manage products
            </Link>
          </div>
          <div className="space-y-2">
            {oosRows.slice(0, 8).map((row) => (
              <div key={`${row.product}-${row.size}`} className="flex items-center justify-between rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm">
                <span className="text-white/80">{row.product}</span>
                <span className="label !text-[0.62rem] text-red-400">{row.size} / Unavailable</span>
              </div>
            ))}
            {loaded && oosRows.length === 0 && <p className="text-sm text-white/45">All sizes are currently available.</p>}
          </div>
        </div>
      </section>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
      <p className="label !text-[0.6rem] text-white/45">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-white/90">{value}</p>
    </div>
  );
}
