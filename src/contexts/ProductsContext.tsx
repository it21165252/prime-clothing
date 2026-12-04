import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_COLOURS, PRODUCTS, defaultSizesFor, type Product } from '../data/products';
import { setAdminSizeStockState } from '../lib/adminStock';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  createCatalogProduct,
  deleteCatalogProduct,
  fetchCatalog,
  setCatalogSizeStock,
  updateCatalogProduct,
  uploadProductImage,
  type ProductInput,
} from '../services/catalog';
import { useAuth } from './AuthContext';

export type { ProductInput };

type ProductsContextValue = {
  products: Product[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  /** Create (no id) or update (id) a product. */
  saveProduct: (input: ProductInput, id?: string) => Promise<void>;
  removeProduct: (id: string) => Promise<void>;
  setSizeStock: (productId: string, size: string, inStock: boolean) => Promise<void>;
  /** Supabase: uploads to the product-images bucket and returns the public URL. Demo: a data URL. */
  uploadImage: (file: File) => Promise<string>;
};

const ProductsContext = createContext<ProductsContextValue | undefined>(undefined);

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function ProductsProvider({ children }: { children: ReactNode }) {
  const { customer } = useAuth();
  // Re-fetch when the signed-in user changes: admins also see hidden products (RLS).
  const customerId = customer?.id ?? null;

  const [products, setProducts] = useState<Product[]>(isSupabaseConfigured ? [] : PRODUCTS);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    try {
      setProducts(await fetchCatalog());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load products.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount / user change
    void refresh();
  }, [refresh, customerId]);

  const saveProduct = useCallback(
    async (input: ProductInput, id?: string) => {
      if (isSupabaseConfigured) {
        if (id) await updateCatalogProduct(id, input);
        else await createCatalogProduct(input, { sizes: defaultSizesFor(input.category), colours: DEFAULT_COLOURS });
        await refresh();
        return;
      }
      // Demo mode: kept in memory for this session only.
      if (id) {
        setProducts((curr) =>
          curr.map((p) =>
            p.id === id
              ? {
                  ...p,
                  name: input.name,
                  subtitle: input.subtitle,
                  category: input.category,
                  group: input.group,
                  price: input.price,
                  compareAtPrice: input.compareAtPrice,
                  description: input.description,
                  images: input.images.length ? input.images : p.images,
                }
              : p
          )
        );
        return;
      }
      const stamp = Date.now();
      const item: Product = {
        id: `prd_custom_${stamp}`,
        slug: `custom-${stamp}`,
        name: input.name,
        subtitle: input.subtitle,
        category: input.category,
        group: input.group,
        price: input.price,
        compareAtPrice: input.compareAtPrice,
        colours: input.colours ?? DEFAULT_COLOURS,
        sizes: input.sizes?.length ? input.sizes : defaultSizesFor(input.category),
        images: input.images.length ? input.images : PRODUCTS[0].images,
        description: input.description,
        details: input.details ?? [],
        fitCare: input.fitCare ?? [],
        isNew: true,
        createdAt: new Date().toISOString(),
      };
      setProducts((curr) => [...curr, item]);
    },
    [refresh]
  );

  const removeProduct = useCallback(
    async (id: string) => {
      if (isSupabaseConfigured) {
        await deleteCatalogProduct(id);
        await refresh();
        return;
      }
      setProducts((curr) => curr.filter((p) => p.id !== id));
    },
    [refresh]
  );

  const setSizeStock = useCallback(async (productId: string, size: string, inStock: boolean) => {
    if (isSupabaseConfigured) await setCatalogSizeStock(productId, size, inStock);
    else setAdminSizeStockState(productId, size, inStock);
    setProducts((curr) =>
      curr.map((p) => (p.id === productId ? { ...p, stock: { ...(p.stock ?? {}), [size]: inStock ? 10 : 0 } } : p))
    );
  }, []);

  const uploadImage = useCallback(
    (file: File) => (isSupabaseConfigured ? uploadProductImage(file) : readFileAsDataUrl(file)),
    []
  );

  const value = useMemo(
    () => ({ products, loading, error, refresh, saveProduct, removeProduct, setSizeStock, uploadImage }),
    [products, loading, error, refresh, saveProduct, removeProduct, setSizeStock, uploadImage]
  );

  return <ProductsContext.Provider value={value}>{children}</ProductsContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useProducts() {
  const ctx = useContext(ProductsContext);
  if (!ctx) throw new Error('useProducts must be used within a ProductsProvider');
  return ctx;
}
