import { useMemo, useState } from 'react';
import { AdminSearchInput } from '../../components/admin/AdminSearchInput';
import { DarkSelect } from '../../components/admin/DarkSelect';
import { toast } from 'sonner';
import { CATEGORY_LABELS, stockFor, type Product } from '../../data/products';
import { useProducts } from '../../contexts/ProductsContext';
import { formatLKR } from '../../lib/format';

type Draft = Pick<Product, 'name' | 'subtitle' | 'price' | 'compareAtPrice' | 'description' | 'category'> & {
  mainImage: string;
  subImages: string[];
};

const MAX_SUB_IMAGES = 5;

const errorText = (err: unknown, fallback: string) => (err instanceof Error && err.message ? err.message : fallback);

function groupFor(category: Product['category']): Product['group'] {
  if (category === 'gloves') return 'riding-gear';
  if (category === 'caps' || category === 'bags') return 'accessories';
  return 'apparel';
}

export default function ProductManagementPage() {
  const { products, loading, error, saveProduct, removeProduct, setSizeStock, uploadImage } = useProducts();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | Product['category']>('all');
  const [active, setActive] = useState<Product | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [deleting, setDeleting] = useState<Product | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((product) => {
      const categoryOk = category === 'all' || product.category === category;
      const queryOk =
        !q ||
        [product.name, product.subtitle, product.category, product.description]
          .join(' ')
          .toLowerCase()
          .includes(q);
      return categoryOk && queryOk;
    });
  }, [query, category, products]);

  const setStock = (productId: string, size: string, inStock: boolean) => {
    setSizeStock(productId, size, inStock).catch((err) => toast.error(errorText(err, 'Could not update stock.')));
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-5xl font-extrabold">Product Management</h1>
          <p className="mt-2 text-sm text-white/55">Manage product display details and size-level stock state.</p>
        </div>
        <button type="button" onClick={() => setShowAdd(true)} className="btn btn-red !h-11">
          Add product
        </button>
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-[1fr_220px]">
        <AdminSearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products" />
        <DarkSelect value={category} onChange={(e) => setCategory(e.target.value as 'all' | Product['category'])}>
          <option value="all">All categories</option>
          {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </DarkSelect>
      </div>

      {error && <p className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
      {loading && <p className="mt-4 text-sm text-white/45">Loading products…</p>}

      <div className="mt-6 overflow-auto rounded-xl border border-white/10 bg-white/5">
        <table className="w-full min-w-[980px] text-sm">
          <thead className="bg-white/5 text-left text-xs uppercase tracking-wider text-white/45">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Size stock state</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((product) => (
              <tr key={product.id} className="border-t border-white/10">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <img src={product.images[0]} alt={product.name} className="h-16 w-14 object-cover" />
                    <div>
                      <p className="font-medium text-white/85">{product.name}</p>
                      <p className="text-xs text-white/45">{product.subtitle}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-white/65">{CATEGORY_LABELS[product.category]}</td>
                <td className="px-4 py-3 text-white/85">{formatLKR(product.price)}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    {product.sizes.map((size) => {
                      const inStock = stockFor(product, size) > 0;
                      return (
                        <button
                          key={`${product.id}-${size}`}
                          type="button"
                          onClick={() => setStock(product.id, size, !inStock)}
                          className={`rounded border px-2 py-1 text-xs transition ${
                            inStock ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-300' : 'border-red-500/50 bg-red-500/20 text-red-300'
                          }`}
                        >
                          {size}: {inStock ? 'In' : 'Out'}
                        </button>
                      );
                    })}
                  </div>
                </td>
                <td className="px-4 py-3 flex items-center gap-3">
                  <button type="button" className="text-red-400 hover:underline" onClick={() => setActive(product)}>
                    Edit
                  </button>
                  <button type="button" className="text-rose-300 hover:underline" onClick={() => setDeleting(product)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {active && (
        <ProductFormModal
          title="Edit product"
          submitLabel="Save"
          initial={{
            name: active.name,
            subtitle: active.subtitle,
            price: active.price,
            compareAtPrice: active.compareAtPrice,
            description: active.description,
            category: active.category,
            mainImage: active.images[0] ?? '',
            subImages: active.images.slice(1, 1 + MAX_SUB_IMAGES),
          }}
          onClose={() => setActive(null)}
          onUpload={uploadImage}
          onSubmit={async (draft) => {
            const images = [draft.mainImage, ...draft.subImages].filter(Boolean);
            try {
              await saveProduct(
                {
                  name: draft.name,
                  subtitle: draft.subtitle,
                  category: draft.category,
                  group: draft.category === active.category ? active.group : groupFor(draft.category),
                  price: draft.price,
                  compareAtPrice: draft.compareAtPrice,
                  description: draft.description,
                  images: images.length ? images : active.images,
                },
                active.id
              );
              toast.success('Product saved');
              setActive(null);
            } catch (err) {
              toast.error(errorText(err, 'Could not save the product.'));
            }
          }}
        />
      )}

      {showAdd && (
        <ProductFormModal
          title="Add product"
          submitLabel="Create product"
          onClose={() => setShowAdd(false)}
          onUpload={uploadImage}
          onSubmit={async (draft) => {
            try {
              await saveProduct({
                name: draft.name,
                subtitle: draft.subtitle,
                category: draft.category,
                group: groupFor(draft.category),
                price: draft.price,
                compareAtPrice: draft.compareAtPrice,
                description: draft.description,
                images: [draft.mainImage, ...draft.subImages].filter(Boolean),
              });
              toast.success('Product created');
              setShowAdd(false);
            } catch (err) {
              toast.error(errorText(err, 'Could not create the product.'));
            }
          }}
        />
      )}

      {deleting && (
        <ConfirmDeleteModal
          title="Delete product"
          message={`Delete ${deleting.name}? This cannot be undone.`}
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            try {
              await removeProduct(deleting.id);
              toast.success('Product deleted');
              setDeleting(null);
            } catch (err) {
              toast.error(errorText(err, 'Could not delete the product.'));
            }
          }}
        />
      )}
    </div>
  );
}

function ProductFormModal({
  title,
  submitLabel,
  initial,
  onClose,
  onSubmit,
  onUpload,
}: {
  title: string;
  submitLabel: string;
  initial?: Draft;
  onClose: () => void;
  onSubmit: (draft: Draft) => Promise<void>;
  onUpload: (file: File) => Promise<string>;
}) {
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<Draft>({
    name: initial?.name ?? '',
    subtitle: initial?.subtitle ?? '',
    price: initial?.price ?? 0,
    compareAtPrice: initial?.compareAtPrice,
    description: initial?.description ?? '',
    category: initial?.category ?? 'tees',
    mainImage: initial?.mainImage ?? '',
    subImages: initial?.subImages ?? [],
  });
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const onMainUpload = async (file: File | null) => {
    if (!file) return;
    setBusy(true);
    try {
      set('mainImage', await onUpload(file));
    } catch (err) {
      toast.error(errorText(err, 'Could not upload the image.'));
    } finally {
      setBusy(false);
    }
  };

  const onSubUpload = async (files: FileList | null) => {
    if (!files?.length) return;
    const remaining = MAX_SUB_IMAGES - draft.subImages.length;
    if (remaining <= 0) return;
    const selected = Array.from(files).slice(0, remaining);
    setBusy(true);
    try {
      const urls = await Promise.all(selected.map(onUpload));
      setDraft((d) => ({ ...d, subImages: [...d.subImages, ...urls].slice(0, MAX_SUB_IMAGES) }));
    } catch (err) {
      toast.error(errorText(err, 'Could not upload the images.'));
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    if (!draft.name.trim()) {
      toast.error('Enter a product name.');
      return;
    }
    setBusy(true);
    try {
      await onSubmit(draft);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 p-4" onClick={onClose}>
      <div className="mx-auto my-8 max-w-2xl rounded-xl border border-white/10 bg-[#141414] p-5" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-xl font-semibold text-white/90">{title}</h2>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <Field label="Name" value={draft.name} onChange={(v) => set('name', v)} />
          <Field label="Subtitle" value={draft.subtitle} onChange={(v) => set('subtitle', v)} />
          <Field label="Price" value={String(draft.price)} onChange={(v) => set('price', Number(v) || 0)} />
          <Field label="Compare at price" value={String(draft.compareAtPrice ?? '')} onChange={(v) => set('compareAtPrice', v ? Number(v) : undefined)} />
          <label className="block">
            <span className="mb-1 block text-xs uppercase tracking-wider text-white/45">Category</span>
            <DarkSelect value={draft.category} onChange={(e) => set('category', e.target.value as Product['category'])} className="w-full">
              {Object.entries(CATEGORY_LABELS).map(([key, value]) => (
                <option key={key} value={key}>
                  {value}
                </option>
              ))}
            </DarkSelect>
          </label>
          <label className="block md:col-span-2">
            <span className="mb-1 block text-xs uppercase tracking-wider text-white/45">Description</span>
            <textarea
              value={draft.description}
              onChange={(e) => set('description', e.target.value)}
              rows={4}
              className="w-full rounded-lg border border-white/20 bg-[#141414] px-3 py-2 text-sm text-white outline-none focus:border-red-500"
            />
          </label>

          <div className="md:col-span-2 space-y-4 rounded-xl border border-white/10 bg-black/20 p-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-white/45">Main picture</p>
              <p className="mt-1 text-xs text-white/40">This is the primary product image shown first.</p>
              <div className="mt-3 flex flex-wrap items-start gap-3">
                <label className="inline-flex cursor-pointer items-center rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-sm text-white/80 hover:bg-white/10">
                  Upload main pic
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      void onMainUpload(e.target.files?.[0] ?? null);
                      e.currentTarget.value = '';
                    }}
                  />
                </label>
                {draft.mainImage && (
                  <div className="relative">
                    <img src={draft.mainImage} alt="Main preview" className="h-28 w-24 rounded object-cover border border-white/10" />
                    <button
                      type="button"
                      className="absolute -right-2 -top-2 rounded-full bg-red-500 px-1.5 text-xs text-white"
                      onClick={() => set('mainImage', '')}
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div>
              <p className="text-xs uppercase tracking-wider text-white/45">Sub pictures</p>
              <p className="mt-1 text-xs text-white/40">Upload up to {MAX_SUB_IMAGES} additional gallery images.</p>
              <div className="mt-3 flex flex-wrap items-start gap-3">
                <label className="inline-flex cursor-pointer items-center rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-sm text-white/80 hover:bg-white/10">
                  Upload sub pics
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      void onSubUpload(e.target.files);
                      e.currentTarget.value = '';
                    }}
                  />
                </label>
                {draft.subImages.map((src, index) => (
                  <div key={`${src.slice(0, 24)}-${index}`} className="relative">
                    <img src={src} alt={`Sub preview ${index + 1}`} className="h-20 w-16 rounded object-cover border border-white/10" />
                    <button
                      type="button"
                      className="absolute -right-2 -top-2 rounded-full bg-red-500 px-1.5 text-xs text-white"
                      onClick={() => set('subImages', draft.subImages.filter((_, i) => i !== index))}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-xs text-white/35">
                {draft.subImages.length}/{MAX_SUB_IMAGES} sub pics selected
              </p>
            </div>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" className="btn btn-outline !h-10 !border-white/25 !text-white" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-red !h-10 disabled:opacity-60" disabled={busy} onClick={() => void submit()}>
            {busy ? 'Working…' : submitLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function ConfirmDeleteModal({ title, message, onClose, onConfirm }: { title: string; message: string; onClose: () => void; onConfirm: () => Promise<void> }) {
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
              void onConfirm().finally(() => setBusy(false));
            }}
          >
            {busy ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs uppercase tracking-wider text-white/45">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full rounded-lg border border-white/20 bg-[#141414] px-3 text-sm text-white outline-none focus:border-red-500"
      />
    </label>
  );
}
