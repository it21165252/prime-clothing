import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { stockFor } from '../../data/products';
import { useProducts } from '../../contexts/ProductsContext';
import { formatLKR } from '../../lib/format';
import { authService, orderService, type Customer, type Order } from '../../services';

export default function DashboardPage() {
  const { products } = useProducts();
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);

  useEffect(() => {
    orderService.listAllOrders().then(setOrders);
    authService.listCustomers().then(setCustomers);
  }, []);

  const pendingOrders = useMemo(() => orders.filter((o) => o.status === 'pending').length, [orders]);
  const oosRows = products.flatMap((product) =>
    product.sizes.filter((size) => stockFor(product, size) <= 0).map((size) => ({ product: product.name, size }))
  );
  const oosCount = oosRows.length;

  return (
    <div>
      <h1 className="font-display text-5xl font-extrabold">Dashboard</h1>
      <p className="mt-2 text-sm text-white/55">Quick view of orders, users and stock availability.</p>

      <section className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total orders" value={String(orders.length)} />
        <StatCard label="Pending orders" value={String(pendingOrders)} />
        <StatCard label="Customers" value={String(customers.length)} />
        <StatCard label="Out of stock sizes" value={String(oosCount)} />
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
            {orders.length === 0 && <p className="text-sm text-white/45">No orders yet.</p>}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/5 p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white/90">Out of stock sizes</h2>
            <Link to="/admin/products" className="text-sm text-red-400 hover:underline">
              Manage products
            </Link>
          </div>
          <div className="space-y-2">
            {oosRows.slice(0, 8).map((row) => (
              <div key={`${row.product}-${row.size}`} className="flex items-center justify-between rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm">
                <span className="text-white/80">{row.product}</span>
                <span className="label !text-[0.62rem] text-red-400">{row.size} / Out</span>
              </div>
            ))}
            {oosRows.length === 0 && <p className="text-sm text-white/45">All size variants are currently in stock.</p>}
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
