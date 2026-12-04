/**
 * Supabase-backed catalogue API (products, images, per-size availability, image uploads).
 * Used by ProductsContext when Supabase is configured.
 */
import { PRODUCT_IMAGES_BUCKET, supabase } from '../lib/supabase';
import type { CategorySlug, Product, ProductColour } from '../data/products';

export type ProductInput = {
  name: string;
  subtitle: string;
  category: CategorySlug;
  group: Product['group'];
  price: number;
  compareAtPrice?: number;
  description: string;
  /** Main image first, then gallery images. */
  images: string[];
  colours?: ProductColour[];
  details?: string[];
  fitCare?: string[];
  isNew?: boolean;
  isBestSeller?: boolean;
  /** Sizes for a new product (all start in stock). Ignored on update. */
  sizes?: string[];
};

type ProductRow = {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  category: CategorySlug;
  product_group: Product['group'];
  price: number | string;
  compare_at_price: number | string | null;
  colours: ProductColour[];
  description: string;
  details: string[];
  fit_care: string[];
  is_new: boolean;
  is_best_seller: boolean;
  created_at: string;
  product_images: { url: string; sort: number }[] | null;
  product_sizes: { size: string; in_stock: boolean; sort: number }[] | null;
};

function rowToProduct(row: ProductRow): Product {
  const sizes = [...(row.product_sizes ?? [])].sort((a, b) => a.sort - b.sort);
  const images = [...(row.product_images ?? [])].sort((a, b) => a.sort - b.sort).map((i) => i.url);
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    subtitle: row.subtitle,
    category: row.category,
    group: row.product_group,
    price: Number(row.price),
    compareAtPrice: row.compare_at_price == null ? undefined : Number(row.compare_at_price),
    colours: row.colours ?? [],
    sizes: sizes.map((s) => s.size),
    images,
    description: row.description,
    details: row.details ?? [],
    fitCare: row.fit_care ?? [],
    isNew: row.is_new,
    isBestSeller: row.is_best_seller,
    // Availability is an in/out switch per size; stockFor() treats any positive number as "in stock".
    stock: Object.fromEntries(sizes.map((s) => [s.size, s.in_stock ? 10 : 0])),
    createdAt: row.created_at,
  };
}

const PRODUCT_SELECT = '*, product_images(url, sort), product_sizes(size, in_stock, sort)';

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'product'
  );
}

export async function fetchCatalog(): Promise<Product[]> {
  const { data, error } = await supabase.from('products').select(PRODUCT_SELECT).order('position', { ascending: true });
  if (error) throw new Error(error.message);
  return (data as unknown as ProductRow[]).map(rowToProduct);
}

async function replaceImages(productId: string, images: string[]) {
  const { error: delError } = await supabase.from('product_images').delete().eq('product_id', productId);
  if (delError) throw new Error(delError.message);
  if (!images.length) return;
  const { error } = await supabase
    .from('product_images')
    .insert(images.map((url, sort) => ({ product_id: productId, url, sort })));
  if (error) throw new Error(error.message);
}

export async function createCatalogProduct(input: ProductInput, defaults: { sizes: string[]; colours: ProductColour[] }): Promise<void> {
  const base = slugify(input.name);
  let id: string | null = null;
  for (let attempt = 0; attempt < 4 && !id; attempt++) {
    const slug = attempt === 0 ? base : `${base}-${Math.random().toString(36).slice(2, 6)}`;
    const { data, error } = await supabase
      .from('products')
      .insert({
        slug,
        name: input.name.trim(),
        subtitle: input.subtitle.trim(),
        category: input.category,
        product_group: input.group,
        price: input.price,
        compare_at_price: input.compareAtPrice ?? null,
        colours: input.colours ?? defaults.colours,
        description: input.description.trim(),
        details: input.details ?? [],
        fit_care: input.fitCare ?? [],
        is_new: input.isNew ?? true,
        is_best_seller: input.isBestSeller ?? false,
      })
      .select('id')
      .single();
    if (error) {
      if (error.code === '23505') continue; // slug taken, retry with a suffix
      throw new Error(error.message);
    }
    id = (data as { id: string }).id;
  }
  if (!id) throw new Error('Could not create the product. Try a different name.');

  const sizes = input.sizes?.length ? input.sizes : defaults.sizes;
  const { error: sizeError } = await supabase
    .from('product_sizes')
    .insert(sizes.map((size, sort) => ({ product_id: id, size, in_stock: true, sort })));
  if (sizeError) throw new Error(sizeError.message);
  await replaceImages(id, input.images);
}

export async function updateCatalogProduct(id: string, input: ProductInput): Promise<void> {
  const { error } = await supabase
    .from('products')
    .update({
      name: input.name.trim(),
      subtitle: input.subtitle.trim(),
      category: input.category,
      product_group: input.group,
      price: input.price,
      compare_at_price: input.compareAtPrice ?? null,
      description: input.description.trim(),
    })
    .eq('id', id);
  if (error) throw new Error(error.message);
  await replaceImages(id, input.images);
}

export async function deleteCatalogProduct(id: string): Promise<void> {
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function setCatalogSizeStock(productId: string, size: string, inStock: boolean): Promise<void> {
  const { error } = await supabase
    .from('product_sizes')
    .update({ in_stock: inStock })
    .eq('product_id', productId)
    .eq('size', size);
  if (error) throw new Error(error.message);
}

export async function uploadProductImage(file: File): Promise<string> {
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const path = `${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(PRODUCT_IMAGES_BUCKET).upload(path, file, {
    cacheControl: '31536000',
    contentType: file.type || undefined,
  });
  if (error) throw new Error(error.message);
  return supabase.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(path).data.publicUrl;
}
