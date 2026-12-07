import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { isDemoBackend } from '../../services';
import { Logo } from '../../components/Logo';
import { AdminNavIcon } from '../../components/admin/AdminNavIcon';

const NAV_ITEMS = [
  { to: '/admin', end: true, label: 'Dashboard', icon: 'dashboard' as const },
  { to: '/admin/orders', end: false, label: 'Order Management', icon: 'orders' as const },
  { to: '/admin/users', end: false, label: 'User Management', icon: 'users' as const },
  { to: '/admin/products', end: false, label: 'Product Management', icon: 'products' as const },
  { to: '/admin/homepage', end: false, label: 'Homepage', icon: 'homepage' as const },
];

export default function AdminLayout() {
  const [open, setOpen] = useState(false);
  const { customer, signOut } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'Admin | Prime Clothing';
    return () => {
      document.title = 'Prime Clothing | Rider Streetwear & Gear | Sri Lanka';
    };
  }, []);

  return (
    // relative: hidden inputs (sr-only, absolutely positioned) in the scrolling content are clipped here
    // instead of stretching the page and showing white below the admin.
    <div className="relative h-screen overflow-hidden bg-[#0c0c0c] text-white flex">
      {open && <button type="button" aria-label="Close menu" className="fixed inset-0 z-40 bg-black/60 md:hidden" onClick={() => setOpen(false)} />}
      <aside
        className={`fixed z-50 h-full w-56 border-r border-white/10 bg-[#0c0c0c] md:relative md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        } transition-transform duration-200`}
      >
        <div className="border-b border-white/10 p-5">
          <div className="flex items-center gap-3">
            <Logo variant="light" className="h-7" />
          </div>
          <p className="mt-3 text-xs uppercase tracking-wider text-white/45">Prime Clothing Admin</p>
        </div>
        <nav className="p-3 space-y-1">
          {NAV_ITEMS.map((item, idx) => (
            <div key={item.to}>
              {idx === 0 && <p className="px-3 pb-2 text-[10px] uppercase tracking-wider text-white/35">Overview</p>}
              {idx === 1 && <p className="px-3 pb-2 pt-4 text-[10px] uppercase tracking-wider text-white/35">Management</p>}
              <NavLink
                to={item.to}
                end={item.end}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                    isActive ? 'bg-red-500/20 text-red-500' : 'text-white/60 hover:bg-white/5 hover:text-white'
                  }`
                }
              >
                <AdminNavIcon id={item.icon} className="h-4 w-4 shrink-0" />
                {item.label}
              </NavLink>
            </div>
          ))}
        </nav>
        <div className="absolute bottom-0 left-0 right-0 space-y-2 border-t border-white/10 p-4">
          {customer && !isDemoBackend && <p className="truncate text-xs text-white/40">{customer.email}</p>}
          <Link to="/" className="block text-sm text-white/55 hover:text-red-400">
            Back to site
          </Link>
          {!isDemoBackend && (
            <button
              type="button"
              className="text-sm text-white/55 hover:text-red-400"
              onClick={() => {
                void signOut().then(() => navigate('/account/login'));
              }}
            >
              Sign out
            </button>
          )}
        </div>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-white/10 px-4 py-3 md:hidden">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="rounded-lg p-2 text-white/80 hover:bg-white/10 hover:text-white"
            aria-label="Toggle menu"
          >
            <span className="block h-0.5 w-5 bg-current" />
            <span className="mt-1.5 block h-0.5 w-5 bg-current" />
            <span className="mt-1.5 block h-0.5 w-5 bg-current" />
          </button>
          <p className="label !text-[0.62rem] text-white/60">Prime Clothing Admin</p>
          <div className="w-9" />
        </header>
        <main className="min-h-0 flex-1 overflow-auto">
          <div className="mx-auto max-w-[1500px] p-4 md:p-8">
            <Suspense fallback={<p className="py-20 text-center text-sm text-white/45">Loading...</p>}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}
