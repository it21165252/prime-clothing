import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import { CATEGORY_LABELS, getProduct, getRelatedProducts, stockFor, type Product } from '../data/products';
import { useCart } from '../contexts/CartContext';
import { useProducts } from '../contexts/ProductsContext';
import { formatLKR, FREE_DELIVERY_THRESHOLD } from '../lib/format';
import { Accordion } from '../components/Accordion';
import { SizeGuideModal } from '../components/SizeGuide';
import { ProductCard } from '../components/ProductCard';
import { RulerIcon, ReturnIcon, TruckIcon } from '../components/Icons';
import NotFoundPage from './NotFoundPage';

export default function ProductPage() {
  const { slug = '' } = useParams();
  const { products, loading } = useProducts();
  const product = getProduct(products, slug);
  if (!product) {
    if (loading) return <div className="min-h-[60vh]" role="status" aria-label="Loading product" />;
    return <NotFoundPage />;
  }
  // Keyed so all selection state resets when moving between products.
  return <ProductView key={product.id} product={product} />;
}

function ProductView({ product }: { product: Product }) {
  const { addItem, openDrawer } = useCart();
  const { products } = useProducts();
  const [colourIdx, setColourIdx] = useState(0);
  const [size, setSize] = useState<string | null>(product.sizes.length === 1 ? product.sizes[0] : null);
  const [imageIdx, setImageIdx] = useState(0);
  const [guideOpen, setGuideOpen] = useState(false);
  const [sizeError, setSizeError] = useState(false);

  useEffect(() => {
    document.title = `${product.name} | Prime Clothing`;
    return () => {
      document.title = 'Prime Clothing | Rider Streetwear & Gear | Sri Lanka';
    };
  }, [product]);

  const colour = product.colours[colourIdx];
  const related = getRelatedProducts(products, product, 4);
  const guideTab = product.category === 'pants' ? 'bottoms' : product.category === 'gloves' ? 'gloves' : 'tops';
  const showGuide = product.sizes.length > 1;
  const galleryImages = product.images.slice(0, 5);

  const add = () => {
    if (!size) {
      setSizeError(true);
      return;
    }
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.images[0],
      price: product.price,
      colour: colour.name,
      size,
      maxQuantity: stockFor(product, size),
    });
    toast.success(`${product.name} added to bag`);
    openDrawer();
  };

  const go = (d: 1 | -1) => setImageIdx((i) => (i + d + galleryImages.length) % galleryImages.length);

  return (
    <div className="mx-auto max-w-[1600px] md:px-8 pb-20">
      <nav className="hidden md:block label !text-[0.62rem] text-neutral-400 py-5" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-ink">Home</Link> / <Link to="/collections/all" className="hover:text-ink">Shop</Link> /{' '}
        <span className="text-ink">{product.name}</span>
      </nav>

      <div className="grid lg:grid-cols-[1.35fr_1fr] gap-6 lg:gap-14">
        {/* Main image + thumbnail row, capped to remaining viewport height */}
        <div className="@container flex flex-col gap-2 max-h-[calc(100svh-6.5rem)] md:max-h-[calc(100svh-10.75rem)]">
          <div className="relative min-h-0 w-full overflow-hidden bg-mist h-[min(calc(100cqw*5/4),calc(100svh-11.25rem))] md:h-[min(calc(100cqw*5/4),calc(100svh-16rem))]">
            <AnimatePresence initial={false} mode="popLayout">
              <motion.img
                key={imageIdx}
                src={galleryImages[imageIdx]}
                alt={`${product.name} image ${imageIdx + 1}`}
                className="absolute inset-0 w-full h-full object-cover"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.12}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -50) go(1);
                  else if (info.offset.x > 50) go(-1);
                }}
              />
            </AnimatePresence>
          </div>
          <div className="grid grid-cols-5 gap-1.5 md:gap-2 h-[4.25rem] md:h-[4.75rem] shrink-0 px-4 md:px-0">
            {galleryImages.map((src, i) => {
              const active = i === imageIdx;
              return (
                <button
                  key={`${src}-${i}`}
                  type="button"
                  onClick={() => setImageIdx(i)}
                  aria-label={`Show image ${i + 1}`}
                  aria-pressed={active}
                  className={`bg-mist overflow-hidden border transition ${
                    active ? 'border-ink' : 'border-neutral-200 hover:border-neutral-400'
                  }`}
                >
                  <img
                    src={src}
                    alt={`${product.name} thumbnail ${i + 1}`}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Info */}
        <div className="px-4 md:px-0">
          <div className="lg:sticky lg:top-[96px]">
            <p className="label text-neutral-500">{CATEGORY_LABELS[product.category]}</p>
            <h1 className="font-display text-4xl md:text-5xl font-extrabold mt-2">{product.name}</h1>
            <p className="text-sm text-neutral-500 mt-1">{product.subtitle}</p>
            <div className="flex items-center gap-3 mt-4">
              <p className={`text-xl font-semibold ${product.compareAtPrice ? 'text-prime' : ''}`}>{formatLKR(product.price)}</p>
              {product.compareAtPrice && <p className="text-neutral-400 line-through">{formatLKR(product.compareAtPrice)}</p>}
            </div>
            <p className="text-xs text-neutral-500 mt-1">Tax included.</p>

            {/* Colour */}
            <div className="mt-8">
              <p className="label mb-3">
                Colour: <span className="text-neutral-500">{colour.name}</span>
              </p>
              <div className="flex gap-3">
                {product.colours.map((c, i) => (
                  <button
                    key={c.name}
                    onClick={() => setColourIdx(i)}
                    aria-label={c.name}
                    aria-pressed={i === colourIdx}
                    className={`w-9 h-9 rounded-full border transition-shadow ${i === colourIdx ? 'ring-2 ring-offset-2 ring-ink border-transparent' : 'border-neutral-300'}`}
                    style={{ background: c.hex }}
                  />
                ))}
              </div>
            </div>

            {/* Size */}
            <div className="mt-8">
              <div className="flex items-center justify-between mb-3">
                <p className={`label ${sizeError ? 'text-prime' : ''}`}>{sizeError ? 'Please select a size' : `Size${size ? `: ${size}` : ''}`}</p>
                {showGuide && (
                  <button onClick={() => setGuideOpen(true)} className="label !text-[0.65rem] inline-flex items-center gap-1.5 underline underline-offset-4">
                    <RulerIcon size={14} /> Size guide
                  </button>
                )}
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {product.sizes.map((s) => {
                  const out = stockFor(product, s) <= 0;
                  return (
                    <button
                      key={s}
                      disabled={out}
                      onClick={() => {
                        setSize(s);
                        setSizeError(false);
                      }}
                      className={`h-12 border text-sm font-semibold transition-colors ${
                        size === s ? 'bg-ink text-white border-ink' : out ? 'border-neutral-200 text-neutral-300 line-through' : sizeError ? 'border-prime' : 'border-neutral-300 hover:border-ink'
                      } ${product.sizes.length === 1 ? 'col-span-2' : ''}`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>

            <button onClick={add} className="btn btn-primary w-full mt-8 !h-14">Add to bag</button>

            <div className="mt-6 grid grid-cols-2 gap-3 text-xs text-neutral-600">
              <div className="flex items-center gap-2"><TruckIcon size={18} /> Free delivery over {formatLKR(FREE_DELIVERY_THRESHOLD)}</div>
              <div className="flex items-center gap-2"><ReturnIcon size={18} /> Easy returns and size swaps</div>
            </div>

            <p className="text-sm text-neutral-600 leading-relaxed mt-8">{product.description}</p>

            <div className="mt-6 border-t border-neutral-200">
              <Accordion title="Details" defaultOpen>
                <ul className="list-disc pl-5 space-y-1">
                  {product.details.map((d) => <li key={d}>{d}</li>)}
                </ul>
              </Accordion>
              <Accordion title="Fit & Care">
                <ul className="list-disc pl-5 space-y-1">
                  {product.fitCare.map((d) => <li key={d}>{d}</li>)}
                </ul>
              </Accordion>
              <Accordion title="Delivery & Returns">
                <p>
                  Island-wide delivery in 2 to 4 working days (Colombo and suburbs usually next day). Free delivery on orders over{' '}
                  {formatLKR(FREE_DELIVERY_THRESHOLD)}, otherwise LKR 450. Cash on delivery available.
                </p>
                <p className="mt-3">
                  Unworn items with tags can be exchanged for a different size or colour. See our{' '}
                  <Link to="/pages/returns" className="underline">returns policy</Link>.
                </p>
              </Accordion>
            </div>
          </div>
        </div>
      </div>

      {/* You may also like */}
      <section className="px-4 md:px-0 pt-20">
        <h2 className="font-display text-4xl md:text-5xl font-extrabold mb-8">You may also like</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-10 md:gap-x-5">
          {related.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      <SizeGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} initialTab={guideTab} />
    </div>
  );
}
