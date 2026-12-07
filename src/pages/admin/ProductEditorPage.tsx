import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { adminApi, galleryImages, thumbnailImage, type AdminProduct, type ProductInput, type VariantInput } from '../../services/admin';
import { MAX_GALLERY_IMAGES } from '../../data/products';
import type { CategoryInfo } from '../../services';
import { useCatalog } from '../../contexts/CatalogContext';
import { deleteR2Object, uploadProductImage } from '../../lib/r2Upload';
import { getErrorMessage } from '../../lib/errorMessage';
import { ChevronLeft, ChevronRight } from '../../components/Icons';
import { DarkSelect } from '../../components/admin/DarkSelect';

const GROUPS: { key: ProductInput['product_group']; label: string }[] = [
  { key: 'apparel', label: 'Apparel' },
  { key: 'riding-gear', label: 'Riding gear' },
  { key: 'accessories', label: 'Accessories' },
];

const inputClass =
  'h-10 w-full rounded-lg border border-white/20 bg-[#141414] px-3 text-sm text-white outline-none focus:border-red-500';
const areaClass =
  'w-full rounded-lg border border-white/20 bg-[#141414] px-3 py-2 text-sm text-white outline-none focus:border-red-500';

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
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

/**
 * Colour images are linked by colour name. After a save, move images of a renamed colour
 * to its new name (same position, same number of colours) and make images of a removed
 * colour shared, so no image is left pointing at a colour that no longer exists.
 */
async function syncColourImages(product: AdminProduct, newNames: string[]) {
  const oldNames = (product.colours ?? []).map((c) => c.name);
  const used = new Set((product.images ?? []).map((i) => i.colour).filter((c): c is string => !!c));
  for (const [i, oldName] of oldNames.entries()) {
    if (!used.has(oldName) || newNames.includes(oldName)) continue;
    const renamedTo = oldNames.length === newNames.length && !oldNames.includes(newNames[i]) ? newNames[i] : null;
    await adminApi.moveColourImages(product.id, oldName, renamedTo);
  }
}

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

export default function ProductEditorPage() {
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
    // Data fetch on mount / id change; state is set after the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  if (!loaded) return <p className="text-sm text-white/45">Loading product...</p>;
  if (!isNew && !product) {
    return (
      <p className="text-sm text-white/55">
        Product not found.{' '}
        <Link to="/admin/products" className="text-red-400 underline">
          Back to products
        </Link>
      </p>
    );
  }

  const afterChange = async () => {
    await load();
    void refresh();
  };

  return (
    <div>
      <Link to="/admin/products" className="text-sm text-white/50 hover:text-white">
        &larr; All products
      </Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-5xl font-extrabold">{isNew ? 'New product' : product?.name}</h1>
        {product && (
          <Link to={`/products/${product.slug}`} className="text-sm text-red-400 hover:underline" target="_blank" rel="noreferrer">
            View in store
          </Link>
        )}
      </div>

      <div className="mt-8 grid gap-10 xl:grid-cols-[1.2fr_1fr]">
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
              await syncColourImages(product, input.colours.map((c) => c.name));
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
          <div className="h-fit rounded-xl border border-dashed border-white/20 p-6 text-sm text-white/45">
            Save the product first, then add sizes and images here.
          </div>
        )}
      </div>
    </div>
  );
}

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs uppercase tracking-wider text-white/45">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-white/35">{hint}</span>}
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
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof ProductInput>(k: K, v: ProductInput[K]) => setF((x) => ({ ...x, [k]: v }));

  const submit = async (e: { preventDefault: () => void }) => {
    e.preventDefault();
    if (!f.name.trim()) return toast.error('Enter a product name.');
    // The page link is made from the name when the product is created and then kept,
    // so links already shared (and past orders) keep working after a rename.
    const base = isNew ? slugify(f.name) : f.slug;
    if (!base) return toast.error('The name needs at least one letter or number.');
    if (!(f.price > 0)) return toast.error('Enter a price above zero.');
    setBusy(true);
    try {
      const slug = isNew ? await adminApi.uniqueSlug(base) : base;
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
      toast.error(msg.includes('duplicate key') ? 'Another product was just saved with this name. Please save again.' : msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <Field
        label="Name"
        hint={`Page link: /products/${(isNew ? slugify(f.name) : f.slug) || 'your-product'}${isNew ? ' (made from the name; a number is added if it is taken)' : ''}`}
      >
        <input className={inputClass} value={f.name} onChange={(e) => set('name', e.target.value)} required />
      </Field>
      <Field label="Subtitle" hint="For example: Oversized fit">
        <input className={inputClass} value={f.subtitle} onChange={(e) => set('subtitle', e.target.value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Category">
          <DarkSelect className="w-full" value={f.category_id ?? ''} onChange={(e) => set('category_id', e.target.value || null)}>
            <option value="">None</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </DarkSelect>
        </Field>
        <Field label="Group">
          <DarkSelect className="w-full" value={f.product_group} onChange={(e) => set('product_group', e.target.value as ProductInput['product_group'])}>
            {GROUPS.map((g) => (
              <option key={g.key} value={g.key}>
                {g.label}
              </option>
            ))}
          </DarkSelect>
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Price (LKR)">
          <input className={inputClass} type="number" min={0} step={50} value={f.price || ''} onChange={(e) => set('price', Number(e.target.value))} required />
        </Field>
        <Field label="Compare at price (LKR)" hint="Optional. Shows the old price crossed out.">
          <input
            className={inputClass}
            type="number"
            min={0}
            step={50}
            value={f.compare_at_price ?? ''}
            onChange={(e) => set('compare_at_price', e.target.value ? Number(e.target.value) : null)}
          />
        </Field>
      </div>

      <div>
        <span className="mb-1.5 block text-xs uppercase tracking-wider text-white/45">Colours</span>
        <div className="space-y-2">
          {f.colours.map((c, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="color"
                className="h-12 w-12 border border-white/20 bg-[#141414] p-1"
                value={c.hex}
                onChange={(e) => set('colours', f.colours.map((x, j) => (j === i ? { ...x, hex: e.target.value } : x)))}
                aria-label="Colour swatch"
              />
              <input
                className={inputClass}
                value={c.name}
                placeholder="Colour name"
                onChange={(e) => set('colours', f.colours.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
              />
              <button type="button" className="label px-3 text-white/45 hover:text-red-400" onClick={() => set('colours', f.colours.filter((_, j) => j !== i))}>
                Remove
              </button>
            </div>
          ))}
        </div>
        <button type="button" className="label mt-2 underline underline-offset-4 text-white/60" onClick={() => set('colours', [...f.colours, { name: '', hex: '#0a0a0a' }])}>
          Add colour
        </button>
      </div>

      <Field label="Description">
        <textarea className={areaClass} rows={4} value={f.description} onChange={(e) => set('description', e.target.value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Details" hint="One per line">
          <textarea className={areaClass} rows={5} value={f.details.join('\n')} onChange={(e) => set('details', e.target.value.split('\n'))} />
        </Field>
        <Field label="Fit and care" hint="One per line">
          <textarea className={areaClass} rows={5} value={f.fit_care.join('\n')} onChange={(e) => set('fit_care', e.target.value.split('\n'))} />
        </Field>
      </div>

      <div className="flex flex-wrap gap-6">
        {([
          ['is_active', 'Live in store'],
          ['is_new', 'New In'],
          ['is_best_seller', 'Best seller'],
        ] as const).map(([k, label]) => (
          <label key={k} className="flex items-center gap-2 text-sm text-white/80">
            <input type="checkbox" className="h-4 w-4 accent-[#e10600]" checked={f[k]} onChange={(e) => set(k, e.target.checked)} />
            {label}
          </label>
        ))}
      </div>

      <div className="flex flex-wrap gap-3 pt-2">
        <button type="submit" className="btn btn-red" disabled={busy}>
          {busy ? 'Saving...' : isNew ? 'Create product' : 'Save product'}
        </button>
        {onDelete && (
          <button
            type="button"
            className="btn btn-outline !border-white/25 !text-white"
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
    .map((v) => ({ size: v.size, is_available: v.is_available }));
  const [rows, setRows] = useState<VariantInput[]>(initial);
  const [busy, setBusy] = useState(false);
  const [newSize, setNewSize] = useState('');

  const addSize = (size: string) => {
    const s = size.trim();
    if (!s || rows.some((r) => r.size.toLowerCase() === s.toLowerCase())) return;
    setRows((r) => [...r, { size: s, is_available: true }]);
  };

  const save = async () => {
    setBusy(true);
    try {
      await adminApi.saveVariants(product.id, rows.filter((r) => r.size.trim()));
      toast.success('Sizes saved');
      await onSaved();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section>
      <h2 className="font-display text-2xl font-bold">Sizes</h2>
      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-white/45">No sizes yet. The product stays out of the store until it has at least one size.</p>
      ) : (
        <div className="mt-4 overflow-hidden rounded-xl border border-white/10">
          <div className="grid grid-cols-[1fr_1fr_auto] gap-2 bg-white/5 px-3 py-2 text-xs uppercase tracking-wider text-white/45">
            <span>Size</span>
            <span>Available</span>
            <span />
          </div>
          {rows.map((r, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-center gap-2 border-t border-white/10 px-3 py-2">
              <input className={inputClass} value={r.size} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, size: e.target.value } : x)))} aria-label="Size" />
              <label className="inline-flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  className="peer sr-only"
                  checked={r.is_available}
                  onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, is_available: e.target.checked } : x)))}
                  aria-label={`${r.size} available`}
                />
                <span className="relative h-6 w-11 rounded-full bg-white/15 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-emerald-500 peer-checked:after:translate-x-5" />
                <span className={`text-xs font-semibold ${r.is_available ? 'text-emerald-300' : 'text-white/45'}`}>{r.is_available ? 'Available' : 'Not available'}</span>
              </label>
              <button type="button" className="label px-2 text-white/45 hover:text-red-400" onClick={() => setRows(rows.filter((_, j) => j !== i))}>
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="mt-3 flex gap-2">
        <input
          className={`${inputClass} max-w-40`}
          placeholder="Size, e.g. M"
          aria-label="New size"
          value={newSize}
          onChange={(e) => setNewSize(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            addSize(newSize);
            setNewSize('');
          }}
        />
        <button
          type="button"
          className="btn btn-outline !h-10 !border-white/25 !text-white"
          onClick={() => {
            addSize(newSize);
            setNewSize('');
          }}
        >
          Add
        </button>
        <button type="button" className="btn btn-red !h-10 ml-auto" onClick={() => void save()} disabled={busy}>
          {busy ? 'Saving...' : 'Save sizes'}
        </button>
      </div>
    </section>
  );
}

type ImageRow = NonNullable<AdminProduct['images']>[number];

const ACCEPT = 'image/jpeg,image/png,image/webp,image/avif';

function ImagesEditor({ product, onChanged }: { product: AdminProduct; onChanged: () => Promise<void> }) {
  const thumb = thumbnailImage(product);
  const colourNames = (product.colours ?? []).map((c) => c.name);
  // Tab: null = images shared by every colour, otherwise one colour's own images.
  const [tab, setTab] = useState<string | null>(null);
  const activeTab = tab !== null && colourNames.includes(tab) ? tab : null;
  const gallery = galleryImages(product, activeTab);
  const tabCount = (c: string | null) => galleryImages(product, c).length;
  const slotsLeft = Math.max(0, MAX_GALLERY_IMAGES - gallery.length);
  const [busy, setBusy] = useState<string | null>(null);
  const thumbRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const run = async (label: string, fn: () => Promise<void>) => {
    setBusy(label);
    try {
      await fn();
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  /** Replace the thumbnail: upload the new file, drop the old row (one thumbnail per product), insert the new one. */
  const uploadThumbnail = async (files: FileList | null) => {
    const file = files?.[0];
    if (thumbRef.current) thumbRef.current.value = '';
    if (!file) return;
    await run(`Uploading ${file.name}...`, async () => {
      const { url, key } = await uploadProductImage(product.slug, file);
      if (thumb) {
        await adminApi.deleteImage(thumb.id);
        if (thumb.r2_key) await deleteR2Object(thumb.r2_key).catch(() => undefined);
      }
      await adminApi.addImage(product.id, url, key, product.name, 0, 'thumbnail');
      toast.success('Thumbnail updated');
      await onChanged();
    });
  };

  const uploadGallery = async (files: FileList | null) => {
    const picked = Array.from(files ?? []);
    if (galleryRef.current) galleryRef.current.value = '';
    if (!picked.length) return;
    if (picked.length > slotsLeft) {
      toast.error(`Only ${slotsLeft} more product image${slotsLeft === 1 ? '' : 's'} allowed (max ${MAX_GALLERY_IMAGES}). Uploading the first ${slotsLeft}.`);
    }
    const batch = picked.slice(0, slotsLeft);
    let order = gallery.length ? Math.max(...gallery.map((i) => i.sort_order)) + 1 : 0;
    for (const file of batch) {
      setBusy(`Uploading ${file.name}...`);
      try {
        const { url, key } = await uploadProductImage(product.slug, file);
        await adminApi.addImage(product.id, url, key, activeTab ? `${product.name} in ${activeTab}` : product.name, order++, 'gallery', activeTab);
        toast.success(`${file.name} uploaded`);
      } catch (e) {
        toast.error(getErrorMessage(e));
      }
    }
    setBusy(null);
    await onChanged();
  };

  const move = (idx: number, dir: -1 | 1) => {
    const next = [...gallery];
    const j = idx + dir;
    if (j < 0 || j >= next.length) return;
    [next[idx], next[j]] = [next[j], next[idx]];
    void run('Saving order...', async () => {
      await adminApi.reorderImages(next.map((i) => i.id));
      await onChanged();
    });
  };

  const remove = (img: ImageRow, what: string) => {
    if (!window.confirm(`Remove this ${what}?`)) return;
    void run('Removing...', async () => {
      await adminApi.deleteImage(img.id);
      if (img.r2_key) await deleteR2Object(img.r2_key).catch(() => undefined);
      await onChanged();
    });
  };

  const fallbackThumb = !thumb && gallery[0];

  return (
    <section className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold">Images</h2>
        {busy && <p className="label mt-3 text-white/50">{busy}</p>}
      </div>

      {/* Thumbnail */}
      <div>
        <div className="flex items-end justify-between gap-4">
          <div>
            <h3 className="label text-white/80">Thumbnail</h3>
            <p className="mt-1 text-xs text-white/45">Shown on product cards, search results and in the bag. One per product.</p>
          </div>
          <label className={`btn btn-red shrink-0 ${busy ? 'opacity-50 pointer-events-none' : ''}`}>
            {thumb ? 'Replace' : 'Upload'}
            <input ref={thumbRef} type="file" accept={ACCEPT} className="sr-only" onChange={(e) => void uploadThumbnail(e.target.files)} />
          </label>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
          {thumb ? (
            <figure className="relative">
              <img src={thumb.url} alt={thumb.alt} className="aspect-[4/5] w-full bg-white/5 object-cover" />
              <span className="absolute left-1.5 top-1.5 bg-red-500 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">Thumbnail</span>
              <figcaption className="mt-1.5 flex justify-end">
                <button type="button" onClick={() => remove(thumb, 'thumbnail')} disabled={!!busy} className="label !text-[0.6rem] text-white/45 hover:text-red-400">
                  Remove
                </button>
              </figcaption>
            </figure>
          ) : (
            <div className="col-span-2 flex aspect-[8/5] items-center justify-center border border-dashed border-white/20 p-3 text-center text-xs text-white/45 sm:col-span-1 sm:aspect-[4/5]">
              {fallbackThumb ? 'None yet. The first product image is used until you upload one.' : 'None yet.'}
            </div>
          )}
        </div>
      </div>

      {/* Gallery */}
      <div>
        <div className="flex items-end justify-between gap-4">
          <div>
            <h3 className="label text-white/80">
              Product images <span className="text-white/45">{gallery.length} / {MAX_GALLERY_IMAGES}</span>
            </h3>
            <p className="mt-1 text-xs text-white/45">
              Product page gallery, up to {MAX_GALLERY_IMAGES} per colour. The first is the large image. When a shopper picks a colour, its images
              show; a colour without its own images shows the "All colours" ones.
            </p>
          </div>
          <label className={`btn btn-red shrink-0 ${busy || slotsLeft === 0 ? 'opacity-50 pointer-events-none' : ''}`} aria-disabled={slotsLeft === 0}>
            Upload
            <input ref={galleryRef} type="file" accept={ACCEPT} multiple disabled={slotsLeft === 0} className="sr-only" onChange={(e) => void uploadGallery(e.target.files)} />
          </label>
        </div>
        {colourNames.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Images for colour">
            {[null, ...colourNames].map((c) => {
              const hex = c ? product.colours?.find((x) => x.name === c)?.hex : undefined;
              const selected = activeTab === c;
              return (
                <button
                  key={c ?? '__all'}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setTab(c)}
                  className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                    selected ? 'border-red-500 bg-red-500/10 text-white' : 'border-white/20 text-white/70 hover:border-white/40'
                  }`}
                >
                  {hex && <span className="h-3.5 w-3.5 rounded-full border border-white/30" style={{ background: hex }} />}
                  {c ?? 'All colours'}
                  <span className="text-white/45">{tabCount(c)}</span>
                </button>
              );
            })}
          </div>
        )}
        {gallery.length === 0 ? (
          <p className="mt-4 text-sm text-white/45">
            {activeTab
              ? `No ${activeTab} images yet. Shoppers who pick ${activeTab} see the "All colours" images.`
              : `No product images yet. ${thumb ? 'The thumbnail is shown on the product page until you add some.' : 'The product stays out of the store until it has at least one image.'}`}
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
            {gallery.map((img, i) => (
              <figure key={img.id} className="relative">
                <img src={img.url} alt={img.alt} className="aspect-[4/5] w-full bg-white/5 object-cover" />
                {i === 0 && <span className="absolute left-1.5 top-1.5 bg-red-500 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">Main</span>}
                <figcaption className="mt-1.5 flex items-center justify-between">
                  <span className="flex gap-1">
                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0 || !!busy} className="flex h-7 w-7 items-center justify-center border border-white/20 text-white/70 disabled:opacity-30" aria-label="Move left">
                      <ChevronLeft size={14} />
                    </button>
                    <button type="button" onClick={() => move(i, 1)} disabled={i === gallery.length - 1 || !!busy} className="flex h-7 w-7 items-center justify-center border border-white/20 text-white/70 disabled:opacity-30" aria-label="Move right">
                      <ChevronRight size={14} />
                    </button>
                  </span>
                  <button type="button" onClick={() => remove(img, 'image')} disabled={!!busy} className="label !text-[0.6rem] text-white/45 hover:text-red-400">
                    Remove
                  </button>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
