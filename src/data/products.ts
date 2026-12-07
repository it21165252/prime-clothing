/**
 * DEMO DATA: placeholder catalogue for the Prime Clothing storefront.
 * With Supabase configured, the live catalogue comes from the pc_products tables
 * (seeded from this file by supabase/migrations/20261205000300_pc_seed_products.sql)
 * and this list is only the offline/demo fallback.
 * Product names, prices and copy are illustrative only. Product images are
 * 3:4 crops of the client-supplied Prime Clothing shoots (public/products/<slug>/,
 * cut from public/categories, public/hero and public/lifestyle) used as stand-ins
 * until per-product photography is shot. Replace this file with data from the
 * Prime Clothing backend (Supabase) once it exists.
 */

export type CategorySlug = 'tees' | 'hoodies' | 'jackets' | 'jerseys' | 'pants' | 'caps' | 'gloves' | 'bags';
export type CollectionHandle =
  | 'all'
  | 'new-in'
  | 'best-sellers'
  | 'tees'
  | 'hoodies'
  | 'jackets'
  | 'pants'
  | 'riding-gear'
  | 'accessories';

export type ProductColour = {
  name: string;
  hex: string;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  /** Category slug (pc_categories.slug). Known demo slugs are listed in CategorySlug. */
  category: CategorySlug | (string & {});
  /** Riding gear = protective/technical pieces; accessories = caps, gloves, bags. */
  group: 'apparel' | 'riding-gear' | 'accessories';
  price: number;
  compareAtPrice?: number;
  colours: ProductColour[];
  sizes: string[];
  /** Listing image (cards, search, bag). Falls back to images[0] when not set; see productThumbnail(). */
  thumbnail?: string;
  /** Product page gallery, up to 4: one large image with the rest below. Shared by all colours. */
  images: string[];
  /** Gallery per colour name, up to 4 each. A colour without its own images uses `images`. */
  colourImages?: Record<string, string[]>;
  description: string;
  details: string[];
  fitCare: string[];
  isNew?: boolean;
  isBestSeller?: boolean;
  /** Sizes listed but currently not available (we do not track stock). */
  unavailableSizes?: string[];
  createdAt: string;
};

/** Main + hover/second image for a product: public/products/<slug>/1.webp, 2.webp. */
const productImages = (slug: string) => [`/products/${slug}/1.webp`, `/products/${slug}/2.webp`];

const APPAREL_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const GLOVE_SIZES = ['S', 'M', 'L', 'XL'];
const ONE_SIZE = ['One Size'];

const BLACK = { name: 'Black', hex: '#0a0a0a' };
const WHITE = { name: 'White', hex: '#f5f5f5' };
const RED = { name: 'Prime Red', hex: '#e10600' };
const GREY = { name: 'Charcoal', hex: '#4a4a4a' };
const SAND = { name: 'Sand', hex: '#cbb89a' };
const NAVY = { name: 'Navy', hex: '#1c2433' };
const BROWN = { name: 'Tan', hex: '#8a5a3b' };
const INDIGO = { name: 'Indigo', hex: '#2f3f63' };
const RUST = { name: 'Rust', hex: '#a4532f' };

export const COLLECTIONS: Record<CollectionHandle, { title: string; blurb: string; hero?: string }> = {
  all: { title: 'Shop All', blurb: 'Every piece in the Prime Clothing line-up.' },
  'new-in': { title: 'New In', blurb: 'Fresh drops built for riders. Get them before they go.' },
  tees: { title: 'T-Shirts', blurb: 'Heavyweight tees cut for life on two wheels.' },
  hoodies: { title: 'Hoodies & Sweats', blurb: 'Brushed fleece for early rides and late nights.' },
  jackets: { title: 'Jackets', blurb: 'Leather, denim and bombers. Some with armour, all with attitude.' },
  pants: { title: 'Pants', blurb: 'Riding jeans and cargos built to move in the saddle.' },
  'riding-gear': { title: 'Riding Gear', blurb: 'Technical jackets, jerseys and riding pants with protection where it counts.' },
  accessories: { title: 'Accessories', blurb: 'Caps, gloves and bags to finish the kit.' },
  'best-sellers': { title: 'Best Sellers', blurb: 'The pieces our riders keep coming back for.' },
};

export const CATEGORY_LABELS: Record<string, string> = {
  tees: 'T-Shirts',
  hoodies: 'Hoodies & Sweats',
  jackets: 'Jackets',
  jerseys: 'Jerseys',
  pants: 'Pants',
  caps: 'Caps',
  gloves: 'Gloves',
  bags: 'Bags',
};

const TEE_CARE = ['Machine wash cold, inside out', 'Do not tumble dry', 'Cool iron, avoid print', 'Do not dry clean'];
const HOODIE_CARE = ['Machine wash 30°C with similar colours', 'Reshape while damp and dry flat', 'Do not bleach'];
const LEATHER_CARE = ['Wipe clean with a damp cloth', 'Condition leather every 3 months', 'Store on a wide hanger away from direct sun'];

export const PRODUCTS: Product[] = [
  {
    id: 'p01', slug: 'prime-core-tee-black', name: 'Prime Core Tee', subtitle: 'Regular fit', category: 'tees', group: 'apparel',
    price: 4450, colours: [BLACK, WHITE], sizes: APPAREL_SIZES,
    images: productImages('prime-core-tee-black'),
    description: 'The everyday rider tee. Heavyweight 220 GSM cotton with a small Prime chest hit and a clean, structured drape that holds its shape after a long day in the saddle.',
    details: ['220 GSM combed cotton jersey', 'Ribbed crew neck', 'Screen-printed chest logo', 'Made in Sri Lanka'],
    fitCare: ['Regular fit, true to size', 'Model is 183 cm and wears M', ...TEE_CARE],
    isBestSeller: true, createdAt: '2026-09-02',
  },
  {
    id: 'p02', slug: 'prime-core-tee-white', name: 'Prime Core Tee', subtitle: 'Regular fit, White', category: 'tees', group: 'apparel',
    price: 4450, colours: [WHITE, BLACK], sizes: APPAREL_SIZES,
    images: productImages('prime-core-tee-white'),
    description: 'Our signature heavyweight tee in optic white. Crisp, minimal and made to layer under a riding jacket.',
    details: ['220 GSM combed cotton jersey', 'Ribbed crew neck', 'Screen-printed chest logo', 'Made in Sri Lanka'],
    fitCare: ['Regular fit, true to size', 'Model is 180 cm and wears M', ...TEE_CARE],
    createdAt: '2026-09-02',
  },
  {
    id: 'p03', slug: 'throttle-graphic-tee', name: 'Throttle Graphic Tee', subtitle: 'Oversized fit', category: 'tees', group: 'apparel',
    price: 4950, colours: [BLACK], sizes: APPAREL_SIZES,
    images: productImages('throttle-graphic-tee'),
    description: 'Dropped shoulders, boxy body and a bold front graphic. Built for the meet-up, the coffee run and everything after.',
    details: ['240 GSM cotton', 'Oversized boxy cut with dropped shoulders', 'Front graphic print', 'Made in Sri Lanka'],
    fitCare: ['Oversized fit, size down for a regular look', ...TEE_CARE],
    isNew: true, isBestSeller: true, createdAt: '2026-11-10',
  },
  {
    id: 'p04', slug: 'apex-back-print-tee', name: 'Apex Back Print Tee', subtitle: 'Relaxed fit', category: 'tees', group: 'apparel',
    price: 4950, colours: [WHITE, SAND], sizes: APPAREL_SIZES,
    images: productImages('apex-back-print-tee'),
    description: 'A line-art back print inspired by the corners of the circuit. Relaxed through the body with a soft hand feel.',
    details: ['220 GSM cotton', 'Relaxed fit', 'Large back print, small front logo', 'Made in Sri Lanka'],
    fitCare: ['Relaxed fit, true to size', ...TEE_CARE],
    isNew: true, createdAt: '2026-11-04',
  },
  {
    id: 'p05', slug: 'pit-lane-tee', name: 'Pit Lane Tee', subtitle: 'Relaxed fit', category: 'tees', group: 'apparel',
    price: 4250, colours: [WHITE, BLACK], sizes: APPAREL_SIZES,
    images: productImages('pit-lane-tee'),
    description: 'A relaxed everyday tee with a small front graphic. Easy to wear under an open jacket or with cargos off the bike.',
    details: ['200 GSM cotton', 'Relaxed fit', 'Small front graphic print'],
    fitCare: ['Relaxed fit, true to size', 'Model is 180 cm and wears M', ...TEE_CARE],
    isNew: true, createdAt: '2026-11-12',
  },
  {
    id: 'p06', slug: 'redline-heavyweight-hoodie', name: 'Redline Heavyweight Hoodie', subtitle: 'Oversized fit', category: 'hoodies', group: 'apparel',
    price: 8950, compareAtPrice: 9950, colours: [GREY, BLACK], sizes: APPAREL_SIZES,
    images: productImages('redline-heavyweight-hoodie'),
    description: 'Brushed-back 400 GSM fleece, a double-layer hood and a kangaroo pocket big enough for your gloves. The hoodie for early rides and late nights.',
    details: ['400 GSM brushed fleece', 'Double-layer hood, no drawcords', 'Kangaroo pocket', 'Ribbed cuffs and hem'],
    fitCare: ['Oversized fit, size down for a regular look', ...HOODIE_CARE],
    isBestSeller: true, createdAt: '2026-10-01',
  },
  {
    id: 'p07', slug: 'night-ride-crew', name: 'Night Ride Crew', subtitle: 'Regular fit sweatshirt', category: 'hoodies', group: 'apparel',
    price: 7450, colours: [BLACK, RED], sizes: APPAREL_SIZES,
    images: productImages('night-ride-crew'),
    description: 'A clean crewneck sweatshirt with a woven Prime tab. Warm without the bulk under a jacket.',
    details: ['330 GSM loopback cotton', 'Woven chest tab', 'Ribbed collar, cuffs and hem'],
    fitCare: ['Regular fit, true to size', ...HOODIE_CARE],
    isNew: true, createdAt: '2026-11-15',
  },
  {
    id: 'p08', slug: 'grid-crew', name: 'Grid Crew', subtitle: 'Boxy sweatshirt', category: 'hoodies', group: 'apparel',
    price: 6950, colours: [WHITE, SAND], sizes: APPAREL_SIZES,
    images: productImages('grid-crew'),
    description: 'A soft, boxy crew with a dropped shoulder. The off-bike layer you will live in.',
    details: ['300 GSM brushed cotton blend', 'Boxy cut with dropped shoulders', 'Tonal embroidered logo'],
    fitCare: ['Boxy fit, true to size', ...HOODIE_CARE],
    createdAt: '2026-10-20',
  },
  {
    id: 'p09', slug: 'prime-leather-riding-jacket', name: 'Prime Leather Riding Jacket', subtitle: 'CE Level 1 armour', category: 'jackets', group: 'riding-gear',
    price: 48500, colours: [BLACK], sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    images: productImages('prime-leather-riding-jacket'),
    description: 'Full-grain cowhide with removable CE Level 1 shoulder and elbow armour, a pocket for a back protector and a quilted lining. Classic looks, real protection.',
    details: ['1.1 mm full-grain cowhide', 'Removable CE Level 1 shoulder and elbow armour', 'Back protector pocket', 'YKK zips, two hand pockets, one inside pocket'],
    fitCare: ['Riding fit, size up if wearing a hoodie underneath', ...LEATHER_CARE],
    isBestSeller: true, createdAt: '2026-08-15',
  },
  {
    id: 'p10', slug: 'cafe-racer-leather-jacket', name: 'Café Racer Leather Jacket', subtitle: 'Armour-ready', category: 'jackets', group: 'riding-gear',
    price: 32500, colours: [BLACK, BROWN], sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    images: productImages('cafe-racer-leather-jacket'),
    description: 'A slim café racer cut in soft lambskin with a snap-tab collar and pockets for removable armour. Made for weekend rides through the hill country.',
    details: ['Soft lambskin leather', 'Snap-tab band collar', 'Armour pockets at shoulders and elbows (armour sold separately)'],
    fitCare: ['Slim fit, size up if layering', ...LEATHER_CARE],
    isNew: true, createdAt: '2026-11-08',
  },
  {
    id: 'p11', slug: 'highway-denim-jacket', name: 'Highway Denim Jacket', subtitle: 'Aramid lined', category: 'jackets', group: 'riding-gear',
    price: 24500, colours: [INDIGO], sizes: APPAREL_SIZES,
    images: productImages('highway-denim-jacket'),
    description: 'A trucker jacket that looks like denim and rides like gear. Aramid-lined in the impact zones with a corduroy collar.',
    details: ['13 oz rigid denim', 'Aramid fibre lining at shoulders, elbows and back', 'Corduroy collar'],
    fitCare: ['Regular fit, true to size', 'Wash cold, inside out, rarely', 'Line dry'],
    createdAt: '2026-09-18',
  },
  {
    id: 'p12', slug: 'track-bomber-jacket', name: 'Track Bomber', subtitle: 'Lightweight bomber', category: 'jackets', group: 'apparel',
    price: 14950, colours: [RUST, BLACK], sizes: APPAREL_SIZES,
    images: productImages('track-bomber-jacket'),
    description: 'A lightweight satin bomber for warm-weather evenings, with a two-way zip and a Prime red inner lining.',
    details: ['Satin-finish nylon shell', 'Prime red inner lining', 'Two-way YKK zip', 'Sleeve utility pocket'],
    fitCare: ['Regular fit, true to size', 'Hand wash cold', 'Hang dry'],
    isNew: true, createdAt: '2026-11-18',
  },
  {
    id: 'p13', slug: 'prime-race-jersey', name: 'Prime Race Jersey', subtitle: 'Moisture-wicking', category: 'jerseys', group: 'riding-gear',
    price: 6950, colours: [RED, BLACK], sizes: APPAREL_SIZES,
    images: productImages('prime-race-jersey'),
    description: 'A breathable track and trail jersey with sublimated Prime race graphics. Light, fast-drying and cut long in the back.',
    details: ['Moisture-wicking polyester mesh', 'Sublimated graphics that will not crack or fade', 'Drop-tail hem'],
    fitCare: ['Athletic fit, size up for a looser feel', 'Machine wash cold', 'Do not tumble dry'],
    isBestSeller: true, createdAt: '2026-10-05',
  },
  {
    id: 'p14', slug: 'armoured-riding-gloves', name: 'Armoured Riding Gloves', subtitle: 'Knuckle protection', category: 'gloves', group: 'accessories',
    price: 7950, colours: [BLACK], sizes: GLOVE_SIZES,
    images: productImages('armoured-riding-gloves'),
    description: 'Goatskin palm, hard knuckle protection and touchscreen fingertips. Short-cuff and easy to pull on for city riding.',
    details: ['Goatskin leather palm', 'TPU knuckle protector', 'Touchscreen thumb and index finger', 'Hook-and-loop wrist closure'],
    fitCare: ['Measure around your palm to choose a size', 'Wipe clean, air dry away from heat'],
    isBestSeller: true, createdAt: '2026-07-22',
  },
  {
    id: 'p15', slug: 'prime-logo-cap', name: 'Prime Logo Cap', subtitle: '6-panel washed cotton', category: 'caps', group: 'accessories',
    price: 3450, colours: [GREY, BLACK], sizes: ONE_SIZE,
    images: productImages('prime-logo-cap'),
    description: 'A washed cotton dad cap with an embroidered Prime P on the front and an adjustable strap.',
    details: ['100% washed cotton twill', 'Embroidered front logo', 'Adjustable metal buckle strap'],
    fitCare: ['One size, adjustable', 'Spot clean only'],
    isNew: true, createdAt: '2026-11-01',
  },
  {
    id: 'p16', slug: 'paddock-trucker-cap', name: 'Paddock Trucker Cap', subtitle: 'Mesh back', category: 'caps', group: 'accessories',
    price: 3250, colours: [WHITE, SAND], sizes: ONE_SIZE,
    images: productImages('paddock-trucker-cap'),
    description: 'Structured foam front, breathable mesh back and a snapback closure. Paddock-ready.',
    details: ['Foam front panel', 'Mesh back panels', 'Snapback closure'],
    fitCare: ['One size, adjustable', 'Spot clean only'],
    createdAt: '2026-08-30',
  },
  {
    id: 'p17', slug: 'rider-daypack', name: 'Rider Daypack', subtitle: '20 L, water-resistant', category: 'bags', group: 'accessories',
    price: 12950, colours: [NAVY, BLACK], sizes: ONE_SIZE,
    images: productImages('rider-daypack'),
    description: 'A slim 20 L pack that sits close to your back on the bike. Padded laptop sleeve, chest strap and a helmet hook.',
    details: ['Water-resistant 600D shell', 'Padded 15" laptop sleeve', 'Chest strap and helmet hook', '20 L capacity'],
    fitCare: ['Wipe clean', 'Do not machine wash'],
    createdAt: '2026-09-10',
  },
  {
    id: 'p18', slug: 'kevlar-riding-jeans', name: 'Kevlar Riding Jeans', subtitle: 'Slim straight fit', category: 'pants', group: 'riding-gear',
    price: 19950, colours: [BLACK], sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    images: productImages('kevlar-riding-jeans'),
    description: 'Stretch denim with an aramid lining in the seat and knees, plus pockets for removable hip and knee armour.',
    details: ['12 oz stretch denim', 'Aramid lining at seat and knees', 'Knee and hip armour pockets (armour included)'],
    fitCare: ['Slim straight fit, true to waist size', 'Wash cold, inside out', 'Line dry'],
    isNew: true, createdAt: '2026-11-20',
  },
  {
    id: 'p19', slug: 'utility-cargo-pant', name: 'Utility Cargo Pant', subtitle: 'Relaxed tapered', category: 'pants', group: 'apparel',
    price: 8450, colours: [SAND, BLACK], sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    images: productImages('utility-cargo-pant'),
    description: 'A relaxed tapered cargo in cotton ripstop with snap cargo pockets and an adjustable cuff.',
    details: ['Cotton ripstop', 'Snap cargo pockets', 'Adjustable cuffs'],
    fitCare: ['Relaxed fit, true to waist size', 'Machine wash cold'],
    createdAt: '2026-10-12',
  },
  {
    id: 'p20', slug: 'ghost-rider-hoodie', name: 'Ghost Rider Hoodie', subtitle: 'Back print, oversized fit', category: 'hoodies', group: 'apparel',
    price: 9450, compareAtPrice: 10950, colours: [{ name: 'Sunburst', hex: '#e8b52a' }, BLACK], sizes: APPAREL_SIZES,
    images: productImages('ghost-rider-hoodie'),
    description: 'A heavyweight hoodie with a large skull back print and a small Prime chest hit. Loud on the back, clean on the front.',
    details: ['400 GSM brushed fleece', 'Large screen-printed back graphic', 'Kangaroo pocket', 'Ribbed cuffs and hem'],
    fitCare: ['Oversized fit, size down for a regular look', ...HOODIE_CARE],
    isBestSeller: true, createdAt: '2026-10-25',
  },
];

/** Lifestyle / editorial imagery (demo, Unsplash). */
export const LIFESTYLE = {
  // Hero: client-supplied "Moody Roadster Portrait at Dusk" (upscaled, see public/hero/).
  hero: '/hero/hero-desktop.webp',
  heroJpg: '/hero/hero-desktop.jpg',
  heroMobile: '/hero/hero-mobile.webp',
  heroMobileJpg: '/hero/hero-mobile.jpg',
  heroAlt: 'Rider in a black Prime hoodie and cap leaning on a Royal Enfield motorcycle at dusk',
  // "The Prime Standard" split banner: client-supplied shot (public/lifestyle/).
  ride: '/lifestyle/kawasaki-forest-curve.webp',
  rideJpg: '/lifestyle/kawasaki-forest-curve.jpg',
  rideAlt: 'Rider in black and red Prime gear on a green Kawasaki Ninja ZX-4RR leaning into a forest curve',
  // Homepage category tiles: client-supplied Prime Clothing shots (public/categories/).
  // position = CSS object-position that keeps the subject in frame in 3:4 and 16:10 tiles.
  tees: { webp: '/categories/tees.webp', jpg: '/categories/tees.jpg', alt: 'Smiling rider in a black Prime tee leaning on a workshop wall', position: 'object-[76%_18%]' },
  hoodies: { webp: '/categories/hoodies.webp', jpg: '/categories/hoodies.jpg', alt: 'Rider from behind in a black Prime hoodie in a motorcycle workshop', position: 'object-[66%_20%]' },
  jackets: { webp: '/categories/jackets.webp', jpg: '/categories/jackets.jpg', alt: 'Rider in a black and red riding jacket crouching by a Royal Enfield on a rainy night street', position: 'object-[64%_25%]' },
  ridingGear: { webp: '/categories/riding-gear.webp', jpg: '/categories/riding-gear.jpg', alt: 'Rider in full Prime riding gear on a Royal Enfield through misty tea country', position: 'object-[40%_35%]' },
  accessories: { webp: '/categories/accessories.webp', jpg: '/categories/accessories.jpg', alt: 'Flat lay of a Prime cap, riding gloves, beanie, neck gaiter and key tag', position: 'object-[50%_40%]' },
  // "Dressed for the ride" community banner: client-supplied "Misty Tea Hills Motorcycle Sunset" (public/lifestyle/).
  // Mobile/tablet crop keeps the left group of riders and bikes.
  community: {
    webp: '/lifestyle/misty-tea-hills.webp',
    jpg: '/lifestyle/misty-tea-hills.jpg',
    mobileWebp: '/lifestyle/misty-tea-hills-mobile.webp',
    mobileJpg: '/lifestyle/misty-tea-hills-mobile.jpg',
    alt: 'Three riders with their motorcycles, including a green Kawasaki Ninja, on a road through misty tea hills at sunset',
  },
};

/** Category names loaded from the backend override the built-in labels. */
const categoryNames = new Map<string, string>();

export function setCategoryNames(entries: { slug: string; name: string }[]) {
  categoryNames.clear();
  entries.forEach((c) => categoryNames.set(c.slug, c.name));
}

export function categoryLabel(slug: string): string {
  return categoryNames.get(slug) ?? CATEGORY_LABELS[slug] ?? slug;
}

export function getProduct(list: Product[], slug: string): Product | undefined {
  return list.find((p) => p.slug === slug);
}

export function getCollectionProducts(
  list: Product[],
  handle: string,
  sections?: { newArrivals?: Product[]; bestSellers?: Product[] },
): Product[] {
  switch (handle) {
    case 'new-in':
      if (sections?.newArrivals) return sections.newArrivals;
      return list.filter((p) => p.isNew).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    case 'tees':
    case 'hoodies':
    case 'jackets':
    case 'pants':
      return list.filter((p) => p.category === handle);
    case 'riding-gear':
      return list.filter((p) => p.group === 'riding-gear');
    case 'accessories':
      return list.filter((p) => p.group === 'accessories');
    case 'best-sellers':
      if (sections?.bestSellers) return sections.bestSellers;
      return list.filter((p) => p.isBestSeller);
    default:
      return list;
  }
}

export function getRelatedProducts(list: Product[], product: Product, limit = 4): Product[] {
  const same = list.filter((p) => p.id !== product.id && (p.category === product.category || p.group === product.group));
  const rest = list.filter((p) => p.id !== product.id && !same.includes(p));
  return [...same, ...rest].slice(0, limit);
}

/** Max units of one size per order line (matches pc_place_order). */
export const MAX_LINE_QTY = 20;

/** Most gallery images a product can have (enforced in pc_product_images too). */
export const MAX_GALLERY_IMAGES = 4;

/** The image used for cards, search results and the bag. */
export function productThumbnail(product: Product): string {
  return product.thumbnail ?? product.images[0] ?? '';
}

/** Gallery for the selected colour: its own images, else the shared ones. */
export function galleryForColour(product: Product, colourName: string | undefined): string[] {
  const own = colourName ? product.colourImages?.[colourName] : undefined;
  return own?.length ? own : product.images;
}

/** Image shown when hovering a product card: the first gallery image that is not the thumbnail. */
export function productHoverImage(product: Product): string | undefined {
  const thumb = productThumbnail(product);
  return product.images.find((src) => src !== thumb);
}

export function isSizeAvailable(product: Product, size: string): boolean {
  return !product.unavailableSizes?.includes(size);
}

export function isSoldOut(product: Product): boolean {
  return product.sizes.length > 0 && product.sizes.every((s) => !isSizeAvailable(product, s));
}

export function searchProducts(list: Product[], query: string): Product[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return list.filter((p) =>
    [p.name, p.subtitle, categoryLabel(p.category), p.group, ...p.colours.map((c) => c.name)]
      .join(' ')
      .toLowerCase()
      .includes(q)
  );
}
