import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { isDemoBackend } from '../../services';

/**
 * With Supabase configured, only signed-in users whose user_profiles.role is 'admin' get in
 * (RLS enforces the same on the data). The localStorage demo backend stays open.
 */
export function AdminGuard({ children }: { children: ReactNode }) {
  const { customer, loading, signOut } = useAuth();
  const location = useLocation();

  if (isDemoBackend) return <>{children}</>;

  if (loading) {
    return (
      <div className="grid h-screen place-items-center bg-[#0c0c0c] text-sm text-white/50" role="status">
        Loading…
      </div>
    );
  }

  if (!customer) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/account/login?redirect=${redirect}`} replace />;
  }

  if (customer.role !== 'admin') {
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
