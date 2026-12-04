import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { isDemoBackend } from '../../services';

/**
 * Only signed-in Prime Clothing admins (pc_is_admin()) get past this gate.
 * The storefront bundle stays free of the admin pages themselves.
 */
export function AdminGuard({ children }: { children: ReactNode }) {
  const { customer, loading, isAdmin, adminChecked, signOut } = useAuth();
  const location = useLocation();

  if (isDemoBackend) {
    return (
      <div className="grid h-screen place-items-center bg-[#0c0c0c] p-6 text-white">
        <div className="max-w-sm text-center">
          <h1 className="font-display text-4xl font-extrabold">Admin needs Supabase</h1>
          <p className="mt-3 text-sm text-white/55">
            The demo backend cannot open the admin panel. Connect the Prime Clothing Supabase project to manage products and orders.
          </p>
          <Link to="/" className="btn btn-red !h-10 mt-6">
            Back to site
          </Link>
        </div>
      </div>
    );
  }

  if (loading || (customer && !adminChecked)) {
    return (
      <div className="grid h-screen place-items-center bg-[#0c0c0c] text-sm text-white/50" role="status">
        Loading...
      </div>
    );
  }

  if (!customer) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/account/login?redirect=${redirect}`} replace />;
  }

  if (!isAdmin) {
    return (
      <div className="grid h-screen place-items-center bg-[#0c0c0c] p-6 text-white">
        <div className="max-w-sm text-center">
          <h1 className="font-display text-4xl font-extrabold">Not authorised</h1>
          <p className="mt-3 text-sm text-white/55">
            {customer.email} does not have admin access to Prime Clothing.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/" className="btn btn-outline !h-10 !border-white/25 !text-white">
              Back to site
            </Link>
            <button type="button" className="btn btn-red !h-10" onClick={() => void signOut()}>
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
