import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { AdminSearchInput } from '../../components/admin/AdminSearchInput';
import { useCatalog } from '../../contexts/CatalogContext';
import { getErrorMessage } from '../../lib/errorMessage';
import { adminApi, type AdminProduct, type HomepageSectionKey } from '../../services/admin';

const SECTIONS: { key: HomepageSectionKey; title: string; fallback: string }[] = [
  {
    key: 'new-arrivals',
    title: 'New Arrivals',
    fallback: 'If this list is empty, the storefront shows the 8 newest active products.',
  },
  {
    key: 'best-sellers',
    title: 'Best Sellers',
    fallback: 'If this list is empty, the storefront shows the 8 most ordered products (non-cancelled). Ties use the Best Seller flag, then newest.',
  },
];

function thumb(product: AdminProduct): string | undefined {
  return [...(product.images ?? [])].sort((a, b) => a.sort_order - b.sort_order)[0]?.url;
}

export default function HomepagePage() {
  const { refresh } = useCatalog();
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [items, setItems] = useState<Record<HomepageSectionKey, string[]>>({
    'new-arrivals': [],
    'best-sellers': [],
  });
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<HomepageSectionKey | null>(null);

  const load = () =>
    Promise.all([
      adminApi.listProducts(),
      adminApi.listHomepageItems('new-arrivals'),
      adminApi.listHomepageItems('best-sellers'),
    ])
      .then(([list, arrivals, sellers]) => {
        setProducts(list);
        setItems({ 'new-arrivals': arrivals, 'best-sellers': sellers });
        setError(null);
      })
      .catch((e) => setError(getErrorMessage(e)))
      .finally(() => setLoaded(true));

  useEffect(() => {
    void load();
  }, []);

  const save = async (key: HomepageSectionKey, next: string[]) => {
    const previous = items[key];
    setItems((current) => ({ ...current, [key]: next }));
    setSaving(key);
    try {
      await adminApi.setHomepageItems(key, next);
      await refresh();
      toast.success(`${key === 'new-arrivals' ? 'New Arrivals' : 'Best Sellers'} updated`);
    } catch (e) {
      setItems((current) => ({ ...current, [key]: previous }));
      toast.error(getErrorMessage(e));
    } finally {
      setSaving(null);
    }
  };

  return (
    <div>
      <div>
        <h1 className="font-display text-5xl font-extrabold">Homepage</h1>
        <p className="mt-2 max-w-2xl text-sm text-white/55">
          Choose which products appear in New Arrivals and Best Sellers on the storefront. Drag order is set with the up and down controls. Changes are saved as you make them.
        </p>
      </div>

      {error && <p className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
      {!loaded && <p className="mt-4 text-sm text-white/45">Loading homepage sections...</p>}

      <div className="mt-8 grid gap-8 xl:grid-cols-2">
        {SECTIONS.map((section) => (
          <SectionEditor
            key={section.key}
            title={section.title}
            fallback={section.fallback}
            productIds={items[section.key]}
            catalog={products}
            disabled={saving === section.key || !loaded}
            onChange={(next) => void save(section.key, next)}
          />
        ))}
      </div>
    </div>
  );
}

function SectionEditor({
  title,
  fallback,
  productIds,
  catalog,
  disabled,
  onChange,
}: {
  title: string;
  fallback: string;
  productIds: string[];
  catalog: AdminProduct[];
  disabled: boolean;
  onChange: (next: string[]) => void;
}) {
  const [query, setQuery] = useState('');
  const byId = useMemo(() => new Map(catalog.map((p) => [p.id, p])), [catalog]);
  const rows = productIds.map((id) => byId.get(id)).filter((p): p is AdminProduct => Boolean(p));

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const chosen = new Set(productIds);
    return catalog
      .filter((p) => !chosen.has(p.id))
      .filter((p) => [p.name, p.slug, p.subtitle].join(' ').toLowerCase().includes(q))
      .slice(0, 8);
  }, [catalog, productIds, query]);

  const move = (index: number, dir: -1 | 1) => {
    const next = [...productIds];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    onChange(next);
  };

  return (
    <section className="rounded-xl border border-white/10 bg-white/5 p-4 md:p-5">
      <div className="mb-4">
        <h2 className="font-display text-3xl font-extrabold">{title}</h2>
        <p className="mt-1 text-xs text-white/45">{fallback}</p>
      </div>

      <div className="relative mb-4">
        <AdminSearchInput
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Add a product to ${title}`}
        />
        {query.trim() && (
          <div className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-white/10 bg-[#161616] shadow-xl">
            {suggestions.length === 0 ? (
              <p className="px-3 py-3 text-sm text-white/45">No matching products to add.</p>
            ) : (
              suggestions.map((product) => {
                const img = thumb(product);
                return (
                  <button
                    key={product.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      onChange([...productIds, product.id]);
                      setQuery('');
                    }}
                    className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-white/5 disabled:opacity-50"
                  >
                    {img ? <img src={img} alt="" className="h-10 w-9 object-cover bg-white/5" /> : <div className="h-10 w-9 bg-white/10" />}
                    <span className="text-sm text-white/85">{product.name}</span>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      {rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-white/45">No products in this section yet. The storefront will use the fallback list.</p>
      ) : (
        <ol className="space-y-2">
          {rows.map((product, index) => {
            const img = thumb(product);
            return (
              <li key={product.id} className="flex items-center gap-3 rounded-lg border border-white/10 bg-[#0c0c0c] px-3 py-2">
                <span className="w-6 shrink-0 text-xs text-white/35">{index + 1}</span>
                {img ? <img src={img} alt="" className="h-14 w-12 object-cover bg-white/5" /> : <div className="h-14 w-12 bg-white/10" />}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-white/85">{product.name}</p>
                  <p className="truncate text-xs text-white/45">{product.subtitle}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button type="button" disabled={disabled || index === 0} onClick={() => move(index, -1)} className="rounded px-2 py-1 text-xs text-white/60 hover:bg-white/10 hover:text-white disabled:opacity-30" aria-label={`Move ${product.name} up`}>
                    Up
                  </button>
                  <button type="button" disabled={disabled || index === rows.length - 1} onClick={() => move(index, 1)} className="rounded px-2 py-1 text-xs text-white/60 hover:bg-white/10 hover:text-white disabled:opacity-30" aria-label={`Move ${product.name} down`}>
                    Down
                  </button>
                  <button type="button" disabled={disabled} onClick={() => onChange(productIds.filter((id) => id !== product.id))} className="rounded px-2 py-1 text-xs text-red-400 hover:bg-red-500/10 disabled:opacity-30" aria-label={`Remove ${product.name}`}>
                    Remove
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
