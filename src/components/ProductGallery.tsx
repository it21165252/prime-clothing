import { useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { MAX_GALLERY_IMAGES } from '../data/products';

/**
 * Product page gallery: one large image with the remaining (up to three) below.
 * The images rotate: picking a small one moves it to the large slot and the
 * others follow in order. Clicking or swiping the large image moves to the next.
 */
export function ProductGallery({ images: all, name }: { images: string[]; name: string }) {
  const images = all.slice(0, MAX_GALLERY_IMAGES);
  const n = images.length;
  const [active, setActive] = useState(0);

  if (n === 0) return <div className="aspect-[4/5] md:aspect-[4/3] bg-mist" />;

  // Rotated order: the active image first, then the rest in their original cycle.
  const order = images.map((_, k) => (active + k) % n);
  const [mainIdx, ...restIdx] = order;
  const go = (d: 1 | -1) => setActive((i) => (i + d + n) % n);

  return (
    <LayoutGroup>
      <div className="relative aspect-[4/5] md:aspect-[4/3] bg-mist overflow-hidden">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.img
            key={images[mainIdx]}
            src={images[mainIdx]}
            alt={`${name} image ${mainIdx + 1} of ${n}`}
            className={`absolute inset-0 w-full h-full object-cover object-[50%_30%] select-none ${n > 1 ? 'cursor-pointer' : ''}`}
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            draggable={false}
            drag={n > 1 ? 'x' : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.2}
            onDragEnd={(_, info) => {
              if (info.offset.x < -50) go(1);
              else if (info.offset.x > 50) go(-1);
            }}
            onTap={() => n > 1 && go(1)}
          />
        </AnimatePresence>
        {n > 1 && (
          <p className="absolute bottom-3 right-3 bg-white/90 px-2 py-1 label !text-[0.6rem] pointer-events-none" aria-live="polite">
            {mainIdx + 1} / {n}
          </p>
        )}
      </div>

      {restIdx.length > 0 && (
        <div className="grid grid-cols-3 gap-2 mt-2 px-0">
          {restIdx.map((i, k) => (
            <motion.button
              key={images[i]}
              layout
              transition={{ type: 'spring', stiffness: 380, damping: 34 }}
              type="button"
              onClick={() => setActive((active + k + 1) % n)}
              aria-label={`Show ${name} image ${i + 1}`}
              className="group relative aspect-square bg-mist overflow-hidden focus-visible:outline-2 focus-visible:outline-ink focus-visible:outline-offset-2"
            >
              <img
                src={images[i]}
                alt=""
                loading="lazy"
                draggable={false}
                className="absolute inset-0 w-full h-full object-cover object-[50%_30%] transition-transform duration-500 group-hover:scale-105"
              />
            </motion.button>
          ))}
        </div>
      )}
    </LayoutGroup>
  );
}
