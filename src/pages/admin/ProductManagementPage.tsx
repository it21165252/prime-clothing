import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { AdminSearchInput } from '../../components/admin/AdminSearchInput';
import { DarkSelect } from '../../components/admin/DarkSelect';
import { formatLKR } from '../../lib/format';
import { getErrorMessage } from '../../lib/errorMessage';
import { deleteR2Object } from '../../lib/r2Upload';
import { useCatalog } from '../../contexts/CatalogContext';
import { adminApi, STANDARD_SIZES, type AdminProduct } from '../../services/admin';
import type { CategoryInfo } from '../../services';

function sortedVariants(product: AdminProduct) {
  return [...(product.variants ?? [])].sort((a, b) => a.sort_order - b.sort_order);
}

function mainImage(product: AdminProduct): string | undefined {
  return [...(product.images ?? [])].sort((a, b) => a.sort_order - b.sort_order)[0]?.url;
}

export default function ProductManagementPage() {
  const navigate = useNavigate();
  const { refresh } = useCatalog();
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<CategoryInfo[]>([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | string>('all');
  const [deleting, setDeleting] = useState<AdminProduct | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () =>
    Promise.all([adminApi.listProducts(), adminApi.listCategories()])
      .then(([p, c]) => {
        setProducts(p);
        setCategories(c);
        setError(null);
      })
      .catch((e) => setError(getErrorMessage(e)))
      .finally(() => setLoaded(true));

  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((product) => {
      const categoryOk = category === 'all' || product.category_id === category || product.category?.slug === category;
      const queryOk =
        !q ||
        [product.name, product.subtitle, product.slug, product.category?.name ?? '', product.description]
          .join(' ')
          .toLowerCase()
          .includes(q);
      return categoryOk && queryOk;
    });
  }, [query, category, products]);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-5xl font-extrabold">Product Management</h1>
          <p className="mt-2 text-sm text-white/55">Manage product details, size stock and images.</p>
        </div>
        <Link to="/admin/products/new" className="btn btn-red !h-11">
          Add product
        </Link>
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-[1fr_220px]">
        <AdminSearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products" />
        <DarkSelect value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="all">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </DarkSelect>
      </div>

      {error && <p className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
      {!loaded && <p className="mt-4 text-sm text-white/45">Loading products...</p>}

      <div className="mt-6 overflow-auto rounded-xl border border-white/10 bg-white/5">
        <table className="w-full min-w-[980px] text-sm">
          <thead className="bg-white/5 text-left text-xs uppercase tracking-wider text-white/45">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Size stock</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((product) => {
              const variants = sortedVariants(product);
              const img = mainImage(product);
              return (
                <tr key={product.id} className="border-t border-white/10">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {img ? (
                        <img src={img} alt={product.name} className="h-16 w-14 object-cover bg-white/5" />
                      ) : (
                        <div className="h-16 w-14 bg-white/10" />
                      )}
                      <div>
                        <p className="font-medium text-white/85">{product.name}</p>
                        <p className="text-xs text-white/45">{product.subtitle}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-white/65">{product.category?.name ?? '-'}</td>
                  <td className="px-4 py-3 text-white/85">{formatLKR(Number(product.price))}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      {(variants.length ? variants : STANDARD_SIZES.map((size) => ({ size, stock: 0 }))).map((v) => {
                        const inStock = v.stock > 0;
                        return (
                          <span
                            key={`${product.id}-${v.size}`}
                            className={`rounded border px-2 py-1 text-xs ${
                              inStock ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-300' : 'border-red-500/50 bg-red-500/20 text-red-300'
                            }`}
                          >
                            {v.size}: {variants.length ? v.stock : '-'}
                          </span>
                        );
                      })}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span className={product.is_active ? 'text-emerald-300' : 'text-white/40'}>
                      {product.is_active ? 'Live' : 'Hidden'}
                    </span>
                  </td>
                  <td className="px-4 py-3 flex items-center gap-3">
                    <button type="button" className="text-red-400 hover:underline" onClick={() => navigate(`/admin/products/${product.id}`)}>
                      Edit
                    </button>
                    <button type="button" className="text-rose-300 hover:underline" onClick={() => setDeleting(product)}>
                      Delete
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {loaded && filtered.length === 0 && <p className="px-4 py-6 text-sm text-white/50">No products match your filters.</p>}
      </div>

      {deleting && (
        <ConfirmDeleteModal
          title="Delete product"
          message={`Delete ${deleting.name}? This removes the product, its sizes and images. Past orders keep their copy.`}
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            const keys = (deleting.images ?? []).map((i) => i.r2_key).filter((k): k is string => !!k);
            await adminApi.deleteProduct(deleting.id);
            await Promise.allSettled(keys.map((k) => deleteR2Object(k)));
            toast.success('Product deleted');
            setDeleting(null);
            await load();
            void refresh();
          }}
        />
      )}
    </div>
  );
}

function ConfirmDeleteModal({
  title,
  message,
  onClose,
  onConfirm,
}: {
  title: string;
  message: string;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="fixed inset-0 z-50 bg-black/70 p-4" onClick={onClose}>
      <div className="mx-auto mt-16 max-w-md rounded-xl border border-white/10 bg-[#141414] p-5" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-semibold text-white/90">{title}</h3>
        <p className="mt-2 text-sm text-white/60">{message}</p>
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" className="btn btn-outline !h-10 !border-white/25 !text-white" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-red !h-10 disabled:opacity-60"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              void onConfirm()
                .catch((e) => toast.error(getErrorMessage(e)))
                .finally(() => setBusy(false));
            }}
          >
            {busy ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}
