import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { authService, isDemoBackend } from '../../services';

/** /admin shell: only Prime Clothing admins (pc_admins) get past this gate. */
export default function AdminLayout() {
  const { customer, loading } = useAuth();
  const location = useLocation();
  const [allowed, setAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    if (!customer) return;
    let active = true;
    authService.isAdmin().then((v) => {
      if (active) setAllowed(v);
    });
    return () => {
      active = false;
    };
  }, [customer]);

  useEffect(() => {
    document.title = 'Admin | Prime Clothing';
    return () => {
      document.title = 'Prime Clothing | Rider Streetwear & Gear | Sri Lanka';
    };
  }, []);

  if (isDemoBackend) {
    return (
      <Gate title="Admin needs Supabase">
        Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to manage products and orders.
      </Gate>
    );
  }
  if (loading) return <div className="py-40 text-center label text-neutral-400">Loading...</div>;
  if (!customer) return <Navigate to={`/account/login?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  if (allowed === null) return <div className="py-40 text-center label text-neutral-400">Checking access...</div>;
  if (!allowed) {
    return (
      <Gate title="No admin access">
        You are signed in as {customer.email}, which is not a Prime Clothing admin. Ask an existing admin to add your account.
      </Gate>
    );
  }

  const tab = ({ isActive }: { isActive: boolean }) =>
    `label pb-4 -mb-px border-b-2 ${isActive ? 'border-ink text-ink' : 'border-transparent text-neutral-400 hover:text-ink'}`;

  return (
    <div className="mx-auto max-w-[1400px] px-4 md:px-8 py-10 md:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label text-prime">Prime Clothing admin</p>
          <h1 className="font-display text-5xl md:text-6xl font-extrabold mt-1">Store manager</h1>
        </div>
        <Link to="/" className="label underline underline-offset-4">View store</Link>
      </div>
      <nav className="flex gap-8 border-b border-neutral-200 mt-8" aria-label="Admin sections">
        <NavLink to="/admin/products" className={tab}>Products</NavLink>
        <NavLink to="/admin/orders" className={tab}>Orders</NavLink>
      </nav>
      <div className="mt-8">
        <Outlet />
      </div>
    </div>
  );
}

function Gate({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <h1 className="font-display text-5xl font-extrabold">{title}</h1>
      <p className="text-sm text-neutral-500 mt-4 leading-relaxed">{children}</p>
      <Link to="/" className="btn btn-primary mt-8">Back to store</Link>
    </div>
  );
}
