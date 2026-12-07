/**
 * Supabase implementation of the service contracts (dedicated project
 * wlhqutqfpblnbacowfdf). Prime Clothing data lives in pc_ tables.
 */
import type { User } from '@supabase/supabase-js';
import { getSupabase } from '../lib/supabase';
import { forgetGuestOrders, rememberedGuestOrders } from '../lib/guestOrders';
import type { Product, ProductColour } from '../data/products';
import type {
  AuthResult,
  AuthService,
  CatalogService,
  HomepageSection,
  HomepageSectionKey,
  CategoryInfo,
  Customer,
  NewOrder,
  NewsletterService,
  Order,
  OrderService,
} from './types';

// ---------------------------------------------------------------------------
// Catalogue
// ---------------------------------------------------------------------------

export type ProductRow = {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  product_group: Product['group'];
  price: number | string;
  compare_at_price: number | string | null;
  colours: ProductColour[] | null;
  description: string;
  details: string[] | null;
  fit_care: string[] | null;
  is_new: boolean;
  is_best_seller: boolean;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  category: { slug: string; name: string } | null;
  images: ProductImageRow[] | null;
  variants: { id: string; size: string; is_available: boolean; sort_order: number }[] | null;
};

export type ProductImageRole = 'thumbnail' | 'gallery';

export type ProductImageRow = {
  id: string;
  url: string;
  r2_key: string | null;
  alt: string;
  sort_order: number;
  role: ProductImageRole;
  /** Gallery image for one colour (pc_products.colours[].name); null = shared by all colours. */
  colour?: string | null;
};

export const PRODUCT_SELECT =
  'id, slug, name, subtitle, product_group, price, compare_at_price, colours, description, details, fit_care, is_new, is_best_seller, is_active, sort_order, created_at, ' +
  'category:pc_categories(slug, name), images:pc_product_images(id, url, r2_key, alt, sort_order, role, colour), variants:pc_product_variants(id, size, is_available, sort_order)';

const bySort = <T extends { sort_order: number }>(a: T, b: T) => a.sort_order - b.sort_order;

export function rowToProduct(row: ProductRow): Product {
  const variants = [...(row.variants ?? [])].sort(bySort);
  const images = [...(row.images ?? [])].sort(bySort);
  const thumbnail = images.find((i) => i.role === 'thumbnail')?.url;
  const galleryRows = images.filter((i) => i.role !== 'thumbnail');
  const shared = galleryRows.filter((i) => !i.colour).map((i) => i.url);
  const colourImages: Record<string, string[]> = {};
  for (const i of galleryRows) if (i.colour) (colourImages[i.colour] ??= []).push(i.url);
  const colours = row.colours?.length ? row.colours : [{ name: 'Default', hex: '#0a0a0a' }];
  // Default gallery: shared images, else the first colour that has its own, else the thumbnail.
  const firstColourSet = colours.map((c) => colourImages[c.name]).find((l) => l?.length) ?? Object.values(colourImages)[0] ?? [];
  const gallery = shared.length ? shared : firstColourSet;
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    subtitle: row.subtitle,
    category: row.category?.slug ?? 'uncategorised',
    group: row.product_group,
    price: Number(row.price),
    compareAtPrice: row.compare_at_price == null ? undefined : Number(row.compare_at_price),
    colours,
    sizes: variants.map((v) => v.size),
    thumbnail,
    // A product with only a thumbnail still gets a one-image gallery.
    images: gallery.length ? gallery : thumbnail ? [thumbnail] : [],
    colourImages,
    description: row.description,
    details: row.details ?? [],
    fitCare: row.fit_care ?? [],
    isNew: row.is_new,
    isBestSeller: row.is_best_seller,
    unavailableSizes: variants.filter((v) => !v.is_available).map((v) => v.size),
    createdAt: row.created_at.slice(0, 10),
  };
}

class SupabaseCatalogService implements CatalogService {
  async listProducts() {
    const query = (select: string) =>
      getSupabase().from('pc_products').select(select).eq('is_active', true).order('sort_order').order('created_at', { ascending: false });
    // 42703 = undefined column: a newer image migration (colour, then role) is not applied yet.
    // Fall back to older selects so the store stays up without those features.
    const selects = [
      PRODUCT_SELECT,
      PRODUCT_SELECT.replace(', role, colour)', ', role)'),
      PRODUCT_SELECT.replace(', role, colour)', ')'),
    ];
    let { data, error } = await query(selects[0]);
    for (let i = 1; error?.code === '42703' && i < selects.length; i++) ({ data, error } = await query(selects[i]));
    if (error) throw error;
    // Only list products that can actually be bought: at least one image and one size.
    return ((data ?? []) as unknown as ProductRow[])
      .map(rowToProduct)
      .filter((p) => p.images.length > 0 && p.sizes.length > 0);
  }

  async listCategories(): Promise<CategoryInfo[]> {
    const { data, error } = await getSupabase().from('pc_categories').select('id, slug, name').order('sort_order');
    if (error) throw error;
    return data ?? [];
  }

  async listHomepageSections(): Promise<HomepageSection[]> {
    const keys: HomepageSectionKey[] = ['new-arrivals', 'best-sellers'];
    try {
      const results = await Promise.all(
        keys.map(async (key) => {
          const { data, error } = await getSupabase().rpc('pc_homepage_product_ids', { p_key: key });
          if (error) throw error;
          const rows = (data ?? []) as { product_id: string; sort_order: number; source_kind: string }[];
          return {
            key,
            productIds: rows.map((r) => r.product_id),
            sourceKind: (rows[0]?.source_kind === 'fallback' ? 'fallback' : 'curated') as HomepageSection['sourceKind'],
          };
        }),
      );
      return results;
    } catch (e) {
      console.error('[catalog] homepage sections', e);
      // Keep the storefront usable if the RPC is missing: use the product flags.
      const products = await this.listProducts();
      return [
        {
          key: 'new-arrivals',
          productIds: [...products].filter((p) => p.isNew).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((p) => p.id),
          sourceKind: 'fallback',
        },
        {
          key: 'best-sellers',
          productIds: products.filter((p) => p.isBestSeller).slice(0, 8).map((p) => p.id),
          sourceKind: 'fallback',
        },
      ];
    }
  }
}

// ---------------------------------------------------------------------------
// Auth and profile
// ---------------------------------------------------------------------------

type ProfileRow = { user_id: string; full_name: string; phone: string | null; created_at: string };

function friendlyAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login')) return 'Incorrect email or password.';
  if (m.includes('email not confirmed')) return 'Please confirm your email first. Check your inbox for the link.';
  if (m.includes('already registered')) return 'An account with this email already exists. Try signing in.';
  if (m.includes('password')) return message;
  return message || 'Something went wrong. Please try again.';
}

/**
 * Attach guest orders placed on this device to the signed-in account. The server only
 * takes orders that are still guest orders and whose email matches the account.
 */
async function claimRememberedOrders() {
  const ids = rememberedGuestOrders();
  if (!ids.length) return;
  const { error } = await getSupabase().rpc('pc_claim_orders', { p_order_ids: ids });
  // Keep the ids if the call failed (e.g. migration not applied yet) so a later sign-in can retry.
  if (!error) forgetGuestOrders();
}

class SupabaseAuthService implements AuthService {
  private listeners = new Set<(c: Customer | null) => void>();
  private subscribed = false;

  private async toCustomer(user: User | null | undefined): Promise<Customer | null> {
    if (!user) return null;
    const sb = getSupabase();
    // Lazily create the pc_profiles row (no triggers on the shared auth.users table).
    const metaName = typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : null;
    const { data, error } = await sb.rpc('pc_ensure_profile', { p_full_name: metaName, p_phone: null });
    const profile = (error ? null : data) as ProfileRow | null;
    await claimRememberedOrders();
    return {
      id: user.id,
      email: user.email ?? '',
      fullName: profile?.full_name || metaName || (user.email ?? '').split('@')[0],
      phone: profile?.phone ?? undefined,
      createdAt: profile?.created_at ?? user.created_at,
    };
  }

  private ensureSubscribed() {
    if (this.subscribed) return;
    this.subscribed = true;
    getSupabase().auth.onAuthStateChange((event, session) => {
      if (event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION') return;
      // Defer: calling Supabase inside the callback can deadlock the auth lock.
      setTimeout(() => {
        void this.toCustomer(session?.user).then((c) => this.listeners.forEach((l) => l(c)));
      }, 0);
    });
  }

  async getCurrentCustomer() {
    this.ensureSubscribed();
    const { data } = await getSupabase().auth.getSession();
    return this.toCustomer(data.session?.user);
  }

  async signIn(email: string, password: string): Promise<AuthResult> {
    const { data, error } = await getSupabase().auth.signInWithPassword({ email: email.trim(), password });
    if (error) return { customer: null, error: friendlyAuthError(error.message) };
    return { customer: await this.toCustomer(data.user), error: null };
  }

  async signUp({ email, password, fullName }: { email: string; password: string; fullName: string }): Promise<AuthResult> {
    if (password.length < 6) return { customer: null, error: 'Password must be at least 6 characters.' };
    const { data, error } = await getSupabase().auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: { full_name: fullName.trim() },
        emailRedirectTo: `${window.location.origin}/account`,
      },
    });
    if (error) return { customer: null, error: friendlyAuthError(error.message) };
    if (!data.session) {
      return { customer: null, error: null, notice: 'Check your inbox to confirm your email, then sign in.' };
    }
    return { customer: await this.toCustomer(data.user), error: null };
  }

  async signOut() {
    await getSupabase().auth.signOut();
  }

  async updateProfile(id: string, patch: Partial<Pick<Customer, 'fullName' | 'phone'>>): Promise<AuthResult> {
    const sb = getSupabase();
    const update: Record<string, string | null> = {};
    if (patch.fullName !== undefined) update.full_name = patch.fullName.trim();
    if (patch.phone !== undefined) update.phone = patch.phone.trim() || null;
    const { error } = await sb.from('pc_profiles').update(update).eq('user_id', id);
    if (error) return { customer: null, error: error.message };
    const { data } = await sb.auth.getUser();
    const c = await this.toCustomer(data.user);
    this.listeners.forEach((l) => l(c));
    return { customer: c, error: null };
  }

  async isAdmin() {
    const { data, error } = await getSupabase().rpc('pc_is_admin');
    return !error && data === true;
  }

  onChange(listener: (c: Customer | null) => void) {
    this.ensureSubscribed();
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

type OrderJson = Omit<Order, 'subtotal' | 'deliveryFee' | 'total' | 'lines'> & {
  subtotal: number | string;
  deliveryFee: number | string;
  total: number | string;
  lines: (Omit<Order['lines'][number], 'unitPrice'> & { unitPrice: number | string })[];
};

export function orderFromJson(o: OrderJson): Order {
  return {
    ...o,
    subtotal: Number(o.subtotal),
    deliveryFee: Number(o.deliveryFee),
    total: Number(o.total),
    lines: o.lines.map((l) => ({ ...l, unitPrice: Number(l.unitPrice) })),
  };
}

export type OrderRow = {
  id: string;
  order_number: string;
  customer_id: string | null;
  email: string;
  shipping: Order['shipping'];
  payment_method: Order['paymentMethod'];
  notes: string | null;
  subtotal: number | string;
  delivery_fee: number | string;
  total: number | string;
  status: Order['status'];
  created_at: string;
  items: {
    product_id: string | null;
    slug: string;
    name: string;
    image: string;
    colour: string;
    size: string;
    unit_price: number | string;
    quantity: number;
  }[];
};

export const ORDER_SELECT =
  'id, order_number, customer_id, email, shipping, payment_method, notes, subtotal, delivery_fee, total, status, created_at, ' +
  'items:pc_order_items(product_id, slug, name, image, colour, size, unit_price, quantity)';

export function orderFromRow(r: OrderRow): Order {
  return {
    id: r.id,
    orderNumber: r.order_number,
    customerId: r.customer_id,
    shipping: r.shipping,
    paymentMethod: r.payment_method,
    notes: r.notes ?? undefined,
    subtotal: Number(r.subtotal),
    deliveryFee: Number(r.delivery_fee),
    total: Number(r.total),
    status: r.status,
    createdAt: r.created_at,
    lines: (r.items ?? []).map((i) => ({
      productId: i.product_id ?? '',
      slug: i.slug,
      name: i.name,
      image: i.image,
      colour: i.colour,
      size: i.size,
      unitPrice: Number(i.unit_price),
      quantity: i.quantity,
    })),
  };
}

class SupabaseOrderService implements OrderService {
  async createOrder(input: NewOrder): Promise<Order> {
    const { data, error } = await getSupabase().rpc('pc_place_order', {
      p_order: {
        shipping: input.shipping,
        paymentMethod: input.paymentMethod,
        notes: input.notes ?? '',
        lines: input.lines.map((l) => ({ productId: l.productId, slug: l.slug, colour: l.colour, size: l.size, quantity: l.quantity })),
      },
    });
    if (error) throw new Error(error.message);
    return orderFromJson(data as OrderJson);
  }

  async getOrder(id: string) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    const { data, error } = await getSupabase().rpc('pc_get_order', { p_order_id: id });
    if (error || !data) return null;
    return orderFromJson(data as OrderJson);
  }

  async listOrdersForCustomer(customerId: string) {
    const { data, error } = await getSupabase()
      .from('pc_orders')
      .select(ORDER_SELECT)
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false })
      .limit(50);
    if (error || !data) return [];
    return (data as unknown as OrderRow[]).map(orderFromRow);
  }
}

class SupabaseNewsletterService implements NewsletterService {
  async subscribe(email: string) {
    const { error } = await getSupabase()
      .from('pc_newsletter_subscribers')
      .upsert({ email: email.trim().toLowerCase() }, { onConflict: 'email', ignoreDuplicates: true });
    if (error) throw new Error(error.message);
  }
}

export const supabaseCatalogService = new SupabaseCatalogService();
export const supabaseAuthService = new SupabaseAuthService();
export const supabaseOrderService = new SupabaseOrderService();
export const supabaseNewsletterService = new SupabaseNewsletterService();
