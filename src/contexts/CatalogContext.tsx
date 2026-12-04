import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { PRODUCTS, setCategoryNames, type Product } from '../data/products';
import { catalogService, isDemoBackend, type CategoryInfo } from '../services';

type CatalogContextValue = {
  products: Product[];
  categories: CategoryInfo[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
};

const CatalogContext = createContext<CatalogContextValue | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  // Demo backend: the bundled list is ready immediately.
  const [products, setProducts] = useState<Product[]>(isDemoBackend ? PRODUCTS : []);
  const [categories, setCategories] = useState<CategoryInfo[]>([]);
  const [loading, setLoading] = useState(!isDemoBackend);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [list, cats] = await Promise.all([catalogService.listProducts(), catalogService.listCategories()]);
      setCategoryNames(cats);
      setCategories(cats);
      setProducts(list);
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
    <CatalogContext.Provider value={{ products, categories, loading, error, refresh }}>{children}</CatalogContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used within a CatalogProvider');
  return ctx;
}
