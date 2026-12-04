import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { adminApi, STANDARD_SIZES, type AdminProduct, type ProductInput, type VariantInput } from '../../services/admin';
import type { CategoryInfo } from '../../services';
import { useCatalog } from '../../contexts/CatalogContext';
import { deleteR2Object, uploadProductImage } from '../../lib/r2Upload';
import { getErrorMessage } from '../../lib/errorMessage';
import { ChevronLeft, ChevronRight } from '../../components/Icons';

const GROUPS: { key: ProductInput['product_group']; label: string }[] = [
  { key: 'apparel', label: 'Apparel' },
  { key: 'riding-gear', label: 'Riding gear' },
  { key: 'accessories', label: 'Accessories' },
];

const EMPTY: ProductInput = {
  slug: '',
  name: '',
  subtitle: '',
  category_id: null,
  product_group: 'apparel',
  price: 0,
  compare_at_price: null,
  colours: [{ name: 'Black', hex: '#0a0a0a' }],
  description: '',
  details: [],
  fit_care: [],
  is_new: true,
  is_best_seller: false,
  is_active: false,
};

const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

function toInput(p: AdminProduct): ProductInput {
  return {
    slug: p.slug,
    name: p.name,
    subtitle: p.subtitle,
    category_id: p.category_id,
    product_group: p.product_group,
    price: Number(p.price),
    compare_at_price: p.compare_at_price == null ? null : Number(p.compare_at_price),
    colours: p.colours ?? [],
    description: p.description,
    details: p.details ?? [],
    fit_care: p.fit_care ?? [],
    is_new: p.is_new,
    is_best_seller: p.is_best_seller,
    is_active: p.is_active,
  };
}

export default function AdminProductEditPage() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();
  const { refresh } = useCatalog();
  const [categories, setCategories] = useState<CategoryInfo[]>([]);
  const [product, setProduct] = useState<AdminProduct | null>(null);
  const [loaded, setLoaded] = useState(isNew);

  const load = useCallback(async () => {
    if (isNew || !id) return;
    try {
      setProduct(await adminApi.getProduct(id));
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setLoaded(true);
    }
  }, [id, isNew]);

  useEffect(() => {
    adminApi.listCategories().then(setCategories).catch((e) => toast.error(getErrorMessage(e)));
  }, []);
  useEffect(() => {
    // Data fetch on mount / filter change; state is set after the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  if (!loaded) return <p className="label text-neutral-400">Loading product...</p>;
  if (!isNew && !product) return <p className="text-sm text-neutral-500">Product not found. <Link to="/admin/products" className="underline">Back to products</Link></p>;

  const afterChange = async () => {
    await load();
    void refresh();
  };

  return (
    <div>
      <Link to="/admin/products" className="label text-neutral-500 hover:text-ink">&larr; All products</Link>
      <div className="flex flex-wrap items-end justify-between gap-4 mt-3">
        <h2 className="font-display text-4xl font-extrabold">{isNew ? 'New product' : product?.name}</h2>
        {product && (
          <Link to={`/products/${product.slug}`} className="label underline underline-offset-4" target="_blank" rel="noreferrer">
            View in store
          </Link>
        )}
      </div>

      <div className="grid xl:grid-cols-[1.2fr_1fr] gap-10 mt-8">
        <DetailsForm
          key={product?.id ?? 'new'}
          initial={product ? toInput(product) : { ...EMPTY, category_id: categories[0]?.id ?? null }}
          categories={categories}
          isNew={isNew}
          onSave={async (input) => {
            if (isNew) {
              const newId = await adminApi.createProduct(input);
              toast.success('Product created. Add sizes and images next.');
              void refresh();
              navigate(`/admin/products/${newId}`, { replace: true });
            } else if (product) {
              await adminApi.updateProduct(product.id, input);
              toast.success('Product saved');
              await afterChange();
            }
          }}
          onDelete={
            product
              ? async () => {
                  const keys = (product.images ?? []).map((i) => i.r2_key).filter((k): k is string => !!k);
                  await adminApi.deleteProduct(product.id);
                  await Promise.allSettled(keys.map((k) => deleteR2Object(k)));
                  toast.success('Product deleted');
                  void refresh();
                  navigate('/admin/products', { replace: true });
                }
              : undefined
          }
        />

        {product ? (
          <div className="space-y-10">
            <VariantsEditor key={`v-${product.id}-${product.variants?.length}`} product={product} onSaved={afterChange} />
            <ImagesEditor product={product} onChanged={afterChange} />
          </div>
        ) : (
          <div className="border border-dashed border-neutral-300 p-6 text-sm text-neutral-500 h-fit">
            Save the product first, then add sizes, stock and images here.
          </div>
        )}
      </div>
    </div>
  );
}

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="label !text-[0.65rem] block mb-1.5">{label}</span>
      {children}
      {hint && <span className="text-[11px] text-neutral-400 block mt-1">{hint}</span>}
    </label>
  );
}

function DetailsForm({
  initial,
  categories,
  isNew,
  onSave,
  onDelete,
}: {
  initial: ProductInput;
  categories: CategoryInfo[];
  isNew: boolean;
  onSave: (input: ProductInput) => Promise<void>;
  onDelete?: () => Promise<void>;
}) {
  const [f, setF] = useState<ProductInput>(initial);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof ProductInput>(k: K, v: ProductInput[K]) => setF((x) => ({ ...x, [k]: v }));

  const submit = async (e: { preventDefault: () => void }) => {
    e.preventDefault();
    const slug = slugify(f.slug || f.name);
    if (!f.name.trim()) return toast.error('Enter a product name.');
    if (!slug) return toast.error('Enter a URL slug.');
    if (!(f.price > 0)) return toast.error('Enter a price above zero.');
    setBusy(true);
    try {
      await onSave({
        ...f,
        slug,
        name: f.name.trim(),
        subtitle: f.subtitle.trim(),
        colours: f.colours.filter((c) => c.name.trim()).map((c) => ({ name: c.name.trim(), hex: c.hex })),
        details: f.details.map((d) => d.trim()).filter(Boolean),
        fit_care: f.fit_care.map((d) => d.trim()).filter(Boolean),
      });
    } catch (err) {
      const msg = getErrorMessage(err);
      toast.error(msg.includes('duplicate key') ? 'That URL slug is already used by another product.' : msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Name">
          <input
            className="input"
            value={f.name}
            onChange={(e) => {
              set('name', e.target.value);
              if (!slugTouched) set('slug', slugify(e.target.value));
            }}
            required
          />
        </Field>
        <Field label="URL slug" hint={`/products/${f.slug || 'your-product'}`}>
          <input
            className="input"
            value={f.slug}
            onChange={(e) => {
              setSlugTouched(true);
              set('slug', e.target.value.toLowerCase());
            }}
          />
        </Field>
      </div>
      <Field label="Subtitle" hint="For example: Oversized fit">
        <input className="input" value={f.subtitle} onChange={(e) => set('subtitle', e.target.value)} />
      </Field>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Category">
          <select className="input" value={f.category_id ?? ''} onChange={(e) => set('category_id', e.target.value || null)}>
            <option value="">None</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </Field>
        <Field label="Group">
          <select className="input" value={f.product_group} onChange={(e) => set('product_group', e.target.value as ProductInput['product_group'])}>
            {GROUPS.map((g) => (
              <option key={g.key} value={g.key}>{g.label}</option>
            ))}
          </select>
        </Field>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Price (LKR)">
          <input className="input" type="number" min={0} step={50} value={f.price || ''} onChange={(e) => set('price', Number(e.target.value))} required />
        </Field>
        <Field label="Compare at price (LKR)" hint="Optional. Shows the old price crossed out.">
          <input
            className="input"
            type="number"
            min={0}
            step={50}
            value={f.compare_at_price ?? ''}
            onChange={(e) => set('compare_at_price', e.target.value ? Number(e.target.value) : null)}
          />
        </Field>
      </div>

      <div>
        <span className="label !text-[0.65rem] block mb-1.5">Colours</span>
        <div className="space-y-2">
          {f.colours.map((c, i) => (
            <div key={i} className="flex gap-2 items-center">
              <input
                type="color"
                className="w-12 h-12 border border-neutral-300 p-1 bg-white"
                value={c.hex}
                onChange={(e) => set('colours', f.colours.map((x, j) => (j === i ? { ...x, hex: e.target.value } : x)))}
                aria-label="Colour swatch"
              />
              <input
                className="input"
                value={c.name}
                placeholder="Colour name"
                onChange={(e) => set('colours', f.colours.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
              />
              <button type="button" className="label px-3 text-neutral-500 hover:text-prime" onClick={() => set('colours', f.colours.filter((_, j) => j !== i))}>
                Remove
              </button>
            </div>
          ))}
        </div>
        <button type="button" className="label underline underline-offset-4 mt-2" onClick={() => set('colours', [...f.colours, { name: '', hex: '#0a0a0a' }])}>
          Add colour
        </button>
      </div>

      <Field label="Description">
        <textarea className="input" rows={4} value={f.description} onChange={(e) => set('description', e.target.value)} />
      </Field>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Details" hint="One per line">
          <textarea className="input" rows={5} value={f.details.join('\n')} onChange={(e) => set('details', e.target.value.split('\n'))} />
        </Field>
        <Field label="Fit and care" hint="One per line">
          <textarea className="input" rows={5} value={f.fit_care.join('\n')} onChange={(e) => set('fit_care', e.target.value.split('\n'))} />
        </Field>
      </div>

      <div className="flex flex-wrap gap-6">
        {([
          ['is_active', 'Live in store'],
          ['is_new', 'New In'],
          ['is_best_seller', 'Best seller'],
        ] as const).map(([k, label]) => (
          <label key={k} className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="w-4 h-4 accent-[#e10600]" checked={f[k]} onChange={(e) => set(k, e.target.checked)} />
            {label}
          </label>
        ))}
      </div>

      <div className="flex flex-wrap gap-3 pt-2">
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving...' : isNew ? 'Create product' : 'Save product'}</button>
        {onDelete && (
          <button
            type="button"
            className="btn btn-outline"
            disabled={busy}
            onClick={async () => {
              if (!window.confirm('Delete this product, its sizes and images? Past orders keep their copy.')) return;
              setBusy(true);
              try {
                await onDelete();
              } catch (err) {
                toast.error(getErrorMessage(err));
                setBusy(false);
              }
            }}
          >
            Delete
          </button>
        )}
      </div>
    </form>
  );
}

function VariantsEditor({ product, onSaved }: { product: AdminProduct; onSaved: () => Promise<void> }) {
  const initial = [...(product.variants ?? [])]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((v) => ({ size: v.size, stock: v.stock, sku: v.sku }));
  const [rows, setRows] = useState<VariantInput[]>(initial);
  const [busy, setBusy] = useState(false);
  const [newSize, setNewSize] = useState('');

  const addSize = (size: string) => {
    const s = size.trim();
    if (!s || rows.some((r) => r.size.toLowerCase() === s.toLowerCase())) return;
    setRows((r) => [...r, { size: s, stock: 10, sku: null }]);
  };

  const save = async () => {
    setBusy(true);
    try {
      await adminApi.saveVariants(product.id, rows.filter((r) => r.size.trim()));
      toast.success('Sizes and stock saved');
      await onSaved();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section>
      <h3 className="font-display text-2xl font-bold">Sizes and stock</h3>
      <div className="flex flex-wrap gap-2 mt-3">
        {STANDARD_SIZES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => addSize(s)}
            disabled={rows.some((r) => r.size === s)}
            className="min-w-11 h-10 px-3 border border-neutral-300 text-xs font-semibold hover:border-ink disabled:opacity-40"
          >
            + {s}
          </button>
        ))}
        <button type="button" onClick={() => STANDARD_SIZES.forEach(addSize)} className="label underline underline-offset-4 px-2">
          Add S to XXL
        </button>
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-neutral-500 mt-4">No sizes yet. The product stays out of the store until it has at least one size.</p>
      ) : (
        <div className="mt-4 border border-neutral-200">
          <div className="grid grid-cols-[1fr_1fr_1.4fr_auto] gap-2 bg-mist px-3 py-2 label !text-[0.6rem]">
            <span>Size</span>
            <span>Stock</span>
            <span>SKU</span>
            <span />
          </div>
          {rows.map((r, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_1.4fr_auto] gap-2 px-3 py-2 border-t border-neutral-200 items-center">
              <input className="input !h-10" value={r.size} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, size: e.target.value } : x)))} aria-label="Size" />
              <input
                className="input !h-10"
                type="number"
                min={0}
                value={r.stock}
                onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, stock: Number(e.target.value) } : x)))}
                aria-label={`Stock for ${r.size}`}
              />
              <input
                className="input !h-10"
                value={r.sku ?? ''}
                placeholder="Optional"
                onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, sku: e.target.value } : x)))}
                aria-label={`SKU for ${r.size}`}
              />
              <button type="button" className="label px-2 text-neutral-500 hover:text-prime" onClick={() => setRows(rows.filter((_, j) => j !== i))}>
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="flex gap-2 mt-3">
        <input className="input !h-10 max-w-40" placeholder="Other size" value={newSize} onChange={(e) => setNewSize(e.target.value)} />
        <button type="button" className="btn btn-outline !h-10" onClick={() => { addSize(newSize); setNewSize(''); }}>Add</button>
        <button type="button" className="btn btn-primary !h-10 ml-auto" onClick={save} disabled={busy}>{busy ? 'Saving...' : 'Save sizes'}</button>
      </div>
    </section>
  );
}

function ImagesEditor({ product, onChanged }: { product: AdminProduct; onChanged: () => Promise<void> }) {
  const images = [...(product.images ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  const [busy, setBusy] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    let order = images.length ? Math.max(...images.map((i) => i.sort_order)) + 1 : 0;
    for (const file of Array.from(files)) {
      setBusy(`Uploading ${file.name}...`);
      try {
        const { url, key } = await uploadProductImage(product.slug, file);
        await adminApi.addImage(product.id, url, key, product.name, order++);
        toast.success(`${file.name} uploaded`);
      } catch (e) {
        toast.error(getErrorMessage(e));
      }
    }
    setBusy(null);
    if (fileRef.current) fileRef.current.value = '';
    await onChanged();
  };

  const move = async (idx: number, dir: -1 | 1) => {
    const next = [...images];
    const j = idx + dir;
    if (j < 0 || j >= next.length) return;
    [next[idx], next[j]] = [next[j], next[idx]];
    setBusy('Saving order...');
    try {
      await adminApi.reorderImages(next.map((i) => i.id));
      await onChanged();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const remove = async (img: (typeof images)[number]) => {
    if (!window.confirm('Remove this image?')) return;
    setBusy('Removing...');
    try {
      await adminApi.deleteImage(img.id);
      if (img.r2_key) await deleteR2Object(img.r2_key).catch(() => undefined);
      await onChanged();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <section>
      <div className="flex items-end justify-between gap-4">
        <div>
          <h3 className="font-display text-2xl font-bold">Images</h3>
          <p className="text-xs text-neutral-500 mt-1">First image is the main photo, second shows on hover. Uploads are resized to WebP and stored on Cloudflare R2.</p>
        </div>
        <label className={`btn btn-red shrink-0 ${busy ? 'opacity-50 pointer-events-none' : ''}`}>
          Upload
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="sr-only" onChange={(e) => upload(e.target.files)} />
        </label>
      </div>
      {busy && <p className="label text-neutral-500 mt-3">{busy}</p>}
      {images.length === 0 ? (
        <p className="text-sm text-neutral-500 mt-4">No images yet. The product stays out of the store until it has at least one image.</p>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 mt-4">
          {images.map((img, i) => (
            <figure key={img.id} className="relative group">
              <img src={img.url} alt={img.alt} className="w-full aspect-[4/5] object-cover bg-mist" />
              {i === 0 && <span className="absolute top-1.5 left-1.5 label !text-[0.55rem] bg-ink text-white px-1.5 py-0.5">Main</span>}
              <figcaption className="flex items-center justify-between mt-1.5">
                <span className="flex gap-1">
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0 || !!busy} className="w-7 h-7 border border-neutral-300 flex items-center justify-center disabled:opacity-30" aria-label="Move left">
                    <ChevronLeft size={14} />
                  </button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === images.length - 1 || !!busy} className="w-7 h-7 border border-neutral-300 flex items-center justify-center disabled:opacity-30" aria-label="Move right">
                    <ChevronRight size={14} />
                  </button>
                </span>
                <button type="button" onClick={() => remove(img)} disabled={!!busy} className="label !text-[0.6rem] text-neutral-500 hover:text-prime">
                  Remove
                </button>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </section>
  );
}
