/**
 * Admin data access for /admin (Supabase only). Every write is checked by RLS
 * with pc_is_admin(), so these calls fail for anyone who is not in pc_admins.
 */
import { getSupabase } from '../lib/supabase';
import { invokeAdminFunction } from '../lib/adminFunctions';
import { ORDER_SELECT, PRODUCT_SELECT, orderFromRow, type OrderRow, type ProductImageRole, type ProductRow } from './supabase';
import type { CategoryInfo, HomepageSectionKey, Order, OrderStatus } from './types';
import type { ProductColour } from '../data/products';

export type { HomepageSectionKey };

export type AdminProduct = ProductRow & { category_id: string | null };
export type AdminOrder = Order & { email: string };

export type AdminProfile = {
  user_id: string;
  email: string | null;
  full_name: string;
  phone: string | null;
  created_at: string;
  is_admin: boolean;
};

export type ProductInput = {
  slug: string;
  name: string;
  subtitle: string;
  category_id: string | null;
  product_group: 'apparel' | 'riding-gear' | 'accessories';
  price: number;
  compare_at_price: number | null;
  colours: ProductColour[];
  description: string;
  details: string[];
  fit_care: string[];
  is_new: boolean;
  is_best_seller: boolean;
  is_active: boolean;
};

export type VariantInput = { size: string; is_available: boolean };

function fail(error: { message: string } | null): asserts error is null {
  if (error) throw new Error(error.message);
}

export const STANDARD_SIZES = ['S', 'M', 'L', 'XL', 'XXL'];

const byImageOrder = (a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order;

/** The product's thumbnail row, if one was uploaded. */
export function thumbnailImage(product: AdminProduct) {
  return (product.images ?? []).find((i) => i.role === 'thumbnail');
}

/** Gallery rows (product page images) in display order. `colour` null = shared images; omit for all. */
export function galleryImages(product: AdminProduct, colour?: string | null) {
  return (product.images ?? [])
    .filter((i) => i.role !== 'thumbnail' && (colour === undefined || (i.colour ?? null) === colour))
    .sort(byImageOrder);
}

/** URL to show for a product in admin lists: the thumbnail, else the first gallery image. */
export function adminThumbnailUrl(product: AdminProduct): string | undefined {
  return thumbnailImage(product)?.url ?? galleryImages(product)[0]?.url;
}

export const adminApi = {
  async listCategories(): Promise<CategoryInfo[]> {
    const { data, error } = await getSupabase().from('pc_categories').select('id, slug, name').order('sort_order');
    fail(error);
    return data ?? [];
  },

  async listProducts(): Promise<AdminProduct[]> {
    const { data, error } = await getSupabase()
      .from('pc_products')
      .select(`category_id, ${PRODUCT_SELECT}`)
      .order('sort_order')
      .order('created_at', { ascending: false });
    fail(error);
    return (data ?? []) as unknown as AdminProduct[];
  },

  async getProduct(id: string): Promise<AdminProduct | null> {
    const { data, error } = await getSupabase().from('pc_products').select(`category_id, ${PRODUCT_SELECT}`).eq('id', id).maybeSingle();
    fail(error);
    return (data as unknown as AdminProduct) ?? null;
  },

  async createProduct(input: ProductInput): Promise<string> {
    const sb = getSupabase();
    const { data: last } = await sb.from('pc_products').select('sort_order').order('sort_order', { ascending: false }).limit(1);
    const sort_order = ((last?.[0]?.sort_order as number | undefined) ?? 0) + 1;
    const { data, error } = await sb.from('pc_products').insert({ ...input, sort_order }).select('id').single();
    fail(error);
    return data.id as string;
  },

  /** `base`, or `base-2`, `base-3`... if a product already uses it. */
  async uniqueSlug(base: string): Promise<string> {
    const { data, error } = await getSupabase().from('pc_products').select('slug').like('slug', `${base}%`);
    fail(error);
    const taken = new Set((data ?? []).map((r) => r.slug as string));
    if (!taken.has(base)) return base;
    let n = 2;
    while (taken.has(`${base}-${n}`)) n++;
    return `${base}-${n}`;
  },

  async updateProduct(id: string, input: ProductInput): Promise<void> {
    const { error } = await getSupabase().from('pc_products').update(input).eq('id', id);
    fail(error);
  },

  async deleteProduct(id: string): Promise<void> {
    const { error } = await getSupabase().from('pc_products').delete().eq('id', id);
    fail(error);
  },

  /** Replace the product's sizes: upsert the given rows, delete sizes no longer listed. */
  async saveVariants(productId: string, variants: VariantInput[]): Promise<void> {
    const sb = getSupabase();
    const rows = variants.map((v, i) => ({ product_id: productId, size: v.size.trim(), is_available: v.is_available, sort_order: i }));
    if (rows.length) {
      const { error } = await sb.from('pc_product_variants').upsert(rows, { onConflict: 'product_id,size' });
      fail(error);
    }
    const keep = rows.map((r) => r.size);
    let del = sb.from('pc_product_variants').delete().eq('product_id', productId);
    if (keep.length) del = del.not('size', 'in', `(${keep.map((s) => `"${s.replace(/"/g, '')}"`).join(',')})`);
    const { error } = await del;
    fail(error);
  },

  /** Gallery image (max 4 per product, enforced by a trigger) or the single thumbnail. */
  async addImage(
    productId: string,
    url: string,
    r2Key: string | null,
    alt: string,
    sortOrder: number,
    role: ProductImageRole = 'gallery',
    colour: string | null = null,
  ): Promise<void> {
    const { error } = await getSupabase()
      .from('pc_product_images')
      .insert({ product_id: productId, url, r2_key: r2Key, alt, sort_order: sortOrder, role, ...(colour ? { colour } : {}) });
    fail(error);
  },

  /** Keep colour images attached when a colour is renamed (to = new name) or removed (to = null: they become shared). */
  async moveColourImages(productId: string, from: string, to: string | null): Promise<void> {
    const { error } = await getSupabase().from('pc_product_images').update({ colour: to }).eq('product_id', productId).eq('colour', from);
    fail(error);
  },

  async deleteImage(id: string): Promise<void> {
    const { error } = await getSupabase().from('pc_product_images').delete().eq('id', id);
    fail(error);
  },

  async reorderImages(orderedIds: string[]): Promise<void> {
    const sb = getSupabase();
    const results = await Promise.all(orderedIds.map((id, i) => sb.from('pc_product_images').update({ sort_order: i }).eq('id', id)));
    const bad = results.find((r) => r.error);
    if (bad?.error) throw new Error(bad.error.message);
  },

  async listOrders(status: OrderStatus | 'all'): Promise<AdminOrder[]> {
    let q = getSupabase().from('pc_orders').select(ORDER_SELECT).order('created_at', { ascending: false }).limit(200);
    if (status !== 'all') q = q.eq('status', status);
    const { data, error } = await q;
    fail(error);
    return ((data ?? []) as unknown as OrderRow[]).map((r) => ({ ...orderFromRow(r), email: r.email }));
  },

  async updateOrderStatus(id: string, status: OrderStatus): Promise<void> {
    const { error } = await getSupabase().from('pc_orders').update({ status }).eq('id', id);
    fail(error);
  },

  async listProfiles(): Promise<AdminProfile[]> {
    const { data, error } = await getSupabase().rpc('pc_list_profiles');
    fail(error);
    return (data ?? []) as AdminProfile[];
  },

  async createUser(input: {
    email: string;
    password: string;
    fullName: string;
    phone: string | null;
    role: 'customer' | 'admin';
  }): Promise<{ user_id: string }> {
    return invokeAdminFunction<{ user_id: string }>('pc-admin-create-user', {
      email: input.email,
      password: input.password,
      full_name: input.fullName,
      phone: input.phone,
      role: input.role,
    });
  },

  async setAdmin(userId: string, isAdmin: boolean): Promise<void> {
    const { error } = await getSupabase().rpc('pc_set_admin', { p_user_id: userId, p_is_admin: isAdmin });
    fail(error);
  },

  async updateProfile(userId: string, patch: { full_name: string; phone: string | null }): Promise<void> {
    const { error } = await getSupabase().from('pc_profiles').update(patch).eq('user_id', userId);
    fail(error);
  },

  async listHomepageItems(key: HomepageSectionKey): Promise<string[]> {
    const { data, error } = await getSupabase()
      .from('pc_homepage_section_items')
      .select('product_id, sort_order')
      .eq('section_key', key)
      .order('sort_order');
    fail(error);
    return (data ?? []).map((row) => row.product_id as string);
  },

  async setHomepageItems(key: HomepageSectionKey, productIds: string[]): Promise<void> {
    const sb = getSupabase();
    const { error: delError } = await sb.from('pc_homepage_section_items').delete().eq('section_key', key);
    fail(delError);
    if (productIds.length === 0) {
      await sb.from('pc_homepage_sections').update({ updated_at: new Date().toISOString() }).eq('key', key);
      return;
    }
    const { error } = await sb.from('pc_homepage_section_items').insert(
      productIds.map((product_id, sort_order) => ({ section_key: key, product_id, sort_order })),
    );
    fail(error);
    await sb.from('pc_homepage_sections').update({ updated_at: new Date().toISOString() }).eq('key', key);
  },
};
