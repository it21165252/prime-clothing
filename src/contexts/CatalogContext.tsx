import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { PRODUCTS, setCategoryNames, type Product } from '../data/products';
import { catalogService, isDemoBackend, type CategoryInfo, type HomepageSection } from '../services';

type CatalogContextValue = {
  products: Product[];
  categories: CategoryInfo[];
  newArrivals: Product[];
  bestSellers: Product[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
};

const CatalogContext = createContext<CatalogContextValue | null>(null);

function mapSection(list: Product[], sections: HomepageSection[], key: HomepageSection['key']): Product[] {
  const byId = new Map(list.map((p) => [p.id, p]));
  const ids = sections.find((s) => s.key === key)?.productIds ?? [];
  return ids.map((id) => byId.get(id)).filter((p): p is Product => Boolean(p));
}

export function CatalogProvider({ children }: { children: ReactNode }) {
  // Demo / no-env mock backend: the bundled list is ready immediately.
  // In Supabase mode start empty so the storefront never flashes static PRODUCTS.
  const [products, setProducts] = useState<Product[]>(isDemoBackend ? PRODUCTS : []);
  const [categories, setCategories] = useState<CategoryInfo[]>([]);
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [loading, setLoading] = useState(!isDemoBackend);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [list, cats, home] = await Promise.all([
        catalogService.listProducts(),
        catalogService.listCategories(),
        catalogService.listHomepageSections(),
      ]);
      setCategoryNames(cats);
      setCategories(cats);
      setProducts(list);
      setNewArrivals(mapSection(list, home, 'new-arrivals'));
      setBestSellers(mapSection(list, home, 'best-sellers'));
      setError(null);
    } catch (e) {
      console.error('[catalog]', e);
      setError('We could not load the collection. Please refresh the page.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);

  return (
    <CatalogContext.Provider value={{ products, categories, newArrivals, bestSellers, loading, error, refresh }}>
      {children}
    </CatalogContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used within a CatalogProvider');
  return ctx;
}
