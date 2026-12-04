/**
 * Supabase implementations of the service contracts in ./types.
 * Schema, RLS and RPCs live in supabase/migrations/001_prime_clothing.sql.
 */
import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type {
  AuthResult,
  AuthService,
  Customer,
  NewOrder,
  NewsletterService,
  Order,
  OrderLine,
  OrderService,
  OrderStatus,
  PaymentMethod,
} from './types';

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

type ProfileRow = {
  user_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: 'admin' | 'user';
  created_at: string;
};

function profileToCustomer(row: ProfileRow): Customer {
  return {
    id: row.user_id,
    email: row.email,
    fullName: row.full_name,
    phone: row.phone ?? undefined,
    role: row.role,
    createdAt: row.created_at,
  };
}

function metaName(user: User): string {
  const meta = user.user_metadata as { full_name?: string; name?: string } | undefined;
  return meta?.full_name || meta?.name || (user.email ?? '').split('@')[0] || 'Customer';
}

async function customerForUser(user: User): Promise<Customer> {
  const { data } = await supabase.from('user_profiles').select('*').eq('user_id', user.id).maybeSingle();
  if (data) return profileToCustomer(data as ProfileRow);
  // Profile row not created yet (trigger missing / delayed): fall back to auth metadata.
  return {
    id: user.id,
    email: user.email ?? '',
    fullName: metaName(user),
    role: 'user',
    createdAt: user.created_at,
  };
}

function friendlyAuthError(message: string): string {
  if (/invalid login credentials/i.test(message)) return 'Incorrect email or password.';
  if (/already registered|already exists/i.test(message)) return 'An account with this email already exists.';
  if (/email not confirmed/i.test(message)) return 'Please confirm your email address first, then sign in.';
  if (/password should be at least/i.test(message)) return 'Password must be at least 6 characters.';
  return message;
}

const listeners = new Set<(customer: Customer | null) => void>();
let authSubscribed = false;
let suppressAuthEvents = false;

function emit(customer: Customer | null) {
  listeners.forEach((fn) => fn(customer));
}

function ensureAuthSubscription() {
  if (authSubscribed) return;
  authSubscribed = true;
  supabase.auth.onAuthStateChange((event, session) => {
    if (suppressAuthEvents) return;
    if (event !== 'SIGNED_IN' && event !== 'SIGNED_OUT' && event !== 'USER_UPDATED') return;
    // Do not await other Supabase calls inside this callback (it can deadlock the client).
    setTimeout(() => {
      if (!session) return emit(null);
      void customerForUser(session.user).then(emit);
    }, 0);
  });
}

function randomPassword(): string {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export const supabaseAuthService: AuthService = {
  async getCurrentCustomer() {
    const { data } = await supabase.auth.getSession();
    return data.session ? customerForUser(data.session.user) : null;
  },

  async signIn(email, password): Promise<AuthResult> {
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error || !data.user) return { customer: null, error: friendlyAuthError(error?.message ?? 'Could not sign in.') };
    return { customer: await customerForUser(data.user), error: null };
  },

  async signUp({ email, password, fullName }): Promise<AuthResult> {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: fullName.trim() } },
    });
    if (error) return { customer: null, error: friendlyAuthError(error.message) };
    // With email confirmation on, an already-registered address returns a user with no identities.
    if (data.user && data.user.identities?.length === 0) {
      return { customer: null, error: 'An account with this email already exists.' };
    }
    if (!data.session || !data.user) {
      return { customer: null, error: 'Account created. Check your email to confirm it, then sign in.' };
    }
    return { customer: await customerForUser(data.user), error: null };
  },

  async signOut() {
    await supabase.auth.signOut();
  },

  async updateProfile(id, patch): Promise<AuthResult> {
    const update: Record<string, string | null> = {};
    if (patch.fullName !== undefined) update.full_name = patch.fullName.trim();
    if (patch.phone !== undefined) update.phone = patch.phone.trim() || null;
    const { data, error } = await supabase
      .from('user_profiles')
      .update(update)
      .eq('user_id', id)
      .select('*')
      .maybeSingle();
    if (error) return { customer: null, error: error.message };
    if (!data) return { customer: null, error: 'Profile not found.' };
    const customer = profileToCustomer(data as ProfileRow);
    const { data: session } = await supabase.auth.getSession();
    if (session.session?.user.id === id) emit(customer);
    return { customer, error: null };
  },

  /**
   * Admin: add a customer account. Supabase has no admin-create call from the browser, so this
   * signs the new user up (random password; they can use "Forgot password" later) and then
   * restores the admin session.
   */
  async createCustomer({ fullName, email, phone }): Promise<AuthResult> {
    const { data: current } = await supabase.auth.getSession();
    const adminSession = current.session;
    suppressAuthEvents = true;
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password: randomPassword(),
        options: { data: { full_name: fullName.trim() } },
      });
      if (error) return { customer: null, error: friendlyAuthError(error.message) };
      if (!data.user || data.user.identities?.length === 0) {
        return { customer: null, error: 'An account with this email already exists.' };
      }
      if (adminSession && data.session) {
        const { error: restoreError } = await supabase.auth.setSession({
          access_token: adminSession.access_token,
          refresh_token: adminSession.refresh_token,
        });
        if (restoreError) return { customer: null, error: 'Customer created, but your admin session expired. Sign in again.' };
      }
      if (phone?.trim()) {
        await supabase.from('user_profiles').update({ phone: phone.trim() }).eq('user_id', data.user.id);
      }
      const { data: row } = await supabase.from('user_profiles').select('*').eq('user_id', data.user.id).maybeSingle();
      const customer: Customer = row
        ? profileToCustomer(row as ProfileRow)
        : {
            id: data.user.id,
            email: email.trim(),
            fullName: fullName.trim(),
            phone: phone?.trim() || undefined,
            role: 'user',
            createdAt: data.user.created_at,
          };
      return { customer, error: null };
    } finally {
      suppressAuthEvents = false;
    }
  },

  async deleteCustomer(id) {
    const { error } = await supabase.rpc('admin_delete_customer', { p_user_id: id });
    return !error;
  },

  async listCustomers() {
    const { data, error } = await supabase.from('user_profiles').select('*').order('created_at', { ascending: false });
    if (error || !data) return [];
    return (data as ProfileRow[]).map(profileToCustomer);
  },

  onChange(listener) {
    ensureAuthSubscription();
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

type OrderItemRow = {
  product_id: string | null;
  slug: string;
  name: string;
  image: string;
  colour: string;
  size: string;
  unit_price: number | string;
  quantity: number;
  line_no?: number;
};

type OrderRow = {
  id: string;
  order_number: string;
  user_id: string | null;
  status: OrderStatus;
  payment_method: PaymentMethod;
  full_name: string;
  email: string;
  phone: string;
  address_line1: string;
  address_line2: string | null;
  city: string;
  district: string;
  postal_code: string | null;
  notes: string | null;
  subtotal: number | string;
  delivery_fee: number | string;
  total: number | string;
  created_at: string;
};

function rowToOrder(row: OrderRow, items: OrderItemRow[]): Order {
  const lines: OrderLine[] = [...items]
    .sort((a, b) => (a.line_no ?? 0) - (b.line_no ?? 0))
    .map((i) => ({
      productId: i.product_id ?? '',
      slug: i.slug,
      name: i.name,
      image: i.image,
      colour: i.colour,
      size: i.size,
      unitPrice: Number(i.unit_price),
      quantity: i.quantity,
    }));
  return {
    id: row.id,
    orderNumber: row.order_number,
    customerId: row.user_id,
    lines,
    subtotal: Number(row.subtotal),
    deliveryFee: Number(row.delivery_fee),
    total: Number(row.total),
    shipping: {
      fullName: row.full_name,
      email: row.email,
      phone: row.phone,
      addressLine1: row.address_line1,
      addressLine2: row.address_line2 ?? undefined,
      city: row.city,
      district: row.district,
      postalCode: row.postal_code ?? undefined,
    },
    paymentMethod: row.payment_method,
    notes: row.notes ?? undefined,
    status: row.status,
    createdAt: row.created_at,
  };
}

const ORDER_SELECT = '*, order_items(*)';

type OrderWithItems = OrderRow & { order_items: OrderItemRow[] | null };

function withItemsToOrder(row: OrderWithItems): Order {
  return rowToOrder(row, row.order_items ?? []);
}

export const supabaseOrderService: OrderService = {
  async createOrder(input: NewOrder) {
    const { data, error } = await supabase.rpc('create_order', {
      p_shipping: input.shipping,
      p_payment_method: input.paymentMethod,
      p_notes: input.notes ?? '',
      p_delivery_fee: input.deliveryFee,
      p_user_id: input.customerId,
      p_lines: input.lines.map((l) => ({
        product_id: l.productId,
        colour: l.colour,
        size: l.size,
        quantity: l.quantity,
        unit_price: l.unitPrice,
      })),
    });
    if (error) throw new Error(error.message);
    const created = data as { id: string } | null;
    if (!created) throw new Error('Could not place your order. Please try again.');
    const order = await supabaseOrderService.getOrder(created.id);
    if (!order) throw new Error('Your order was placed but could not be loaded.');
    return order;
  },

  async getOrder(id) {
    const { data, error } = await supabase.rpc('get_order', { p_id: id });
    if (error || !data) return null;
    const payload = data as { order: OrderRow; items: OrderItemRow[] };
    return rowToOrder(payload.order, payload.items ?? []);
  },

  async listOrdersForCustomer(customerId) {
    const { data, error } = await supabase
      .from('orders')
      .select(ORDER_SELECT)
      .eq('user_id', customerId)
      .order('created_at', { ascending: false });
    if (error || !data) return [];
    return (data as OrderWithItems[]).map(withItemsToOrder);
  },

  async listAllOrders() {
    const { data, error } = await supabase.from('orders').select(ORDER_SELECT).order('created_at', { ascending: false });
    if (error || !data) return [];
    return (data as OrderWithItems[]).map(withItemsToOrder);
  },

  async updateOrderStatus(id, status) {
    const { data, error } = await supabase.from('orders').update({ status }).eq('id', id).select(ORDER_SELECT).maybeSingle();
    if (error || !data) return null;
    return withItemsToOrder(data as OrderWithItems);
  },

  async updateOrder(id, patch) {
    const update: Record<string, string | null> = {};
    if (patch.paymentMethod) update.payment_method = patch.paymentMethod;
    if (patch.notes !== undefined) update.notes = patch.notes.trim() || null;
    if (patch.shipping) {
      const s = patch.shipping;
      update.full_name = s.fullName;
      update.email = s.email;
      update.phone = s.phone;
      update.address_line1 = s.addressLine1;
      update.address_line2 = s.addressLine2?.trim() || null;
      update.city = s.city;
      update.district = s.district;
      update.postal_code = s.postalCode?.trim() || null;
    }
    const { data, error } = await supabase.from('orders').update(update).eq('id', id).select(ORDER_SELECT).maybeSingle();
    if (error || !data) return null;
    return withItemsToOrder(data as OrderWithItems);
  },

  async deleteOrder(id) {
    const { data, error } = await supabase.from('orders').delete().eq('id', id).select('id');
    return !error && (data?.length ?? 0) > 0;
  },
};

// ---------------------------------------------------------------------------
// Newsletter
// ---------------------------------------------------------------------------

export const supabaseNewsletterService: NewsletterService = {
  async subscribe(email) {
    const { error } = await supabase.from('newsletter_subscribers').insert({ email: email.trim().toLowerCase() });
    // 23505 = already subscribed, which is a success from the visitor's point of view.
    if (error && error.code !== '23505') throw new Error(error.message);
  },
};
