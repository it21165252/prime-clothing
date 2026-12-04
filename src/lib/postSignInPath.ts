/**
 * Where to send the user after a successful sign-in.
 * Admins go to the admin home unless a specific non-account redirect was
 * requested (for example, returning to checkout). Customers keep the
 * requested path, which defaults to My Account.
 */
export function postSignInPath(requested: string | null | undefined, isAdmin: boolean): string {
  const raw = (requested ?? '').trim();
  const path = !raw ? '/account' : raw.startsWith('/') ? raw : `/${raw}`;
  const pathname = path.split('?')[0].replace(/\/+$/, '') || '/';
  if (isAdmin && (pathname === '/account' || pathname === '/account/login')) {
    return '/admin';
  }
  return path;
}
