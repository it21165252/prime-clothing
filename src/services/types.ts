/**
 * Backend contracts. The storefront only talks to these interfaces. ./supabase
 * implements them on the shared Supabase project (pc_ tables); ./mock is the
 * localStorage demo backend used when Supabase env vars are missing.
 */
import type { Product } from '../data/products';

export type Customer = {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  createdAt: string;
};

/** `notice` is set when sign-up worked but the email must be confirmed first. */
export type AuthResult = { customer: Customer | null; error: string | null; notice?: string | null };

export interface AuthService {
  getCurrentCustomer(): Promise<Customer | null>;
  signIn(email: string, password: string): Promise<AuthResult>;
  signUp(input: { email: string; password: string; fullName: string }): Promise<AuthResult>;
  signOut(): Promise<void>;
  updateProfile(id: string, patch: Partial<Pick<Customer, 'fullName' | 'phone'>>): Promise<AuthResult>;
  onChange(listener: (customer: Customer | null) => void): () => void;
  /** Prime Clothing admin (pc_admins), checked with pc_is_admin(). */
  isAdmin(): Promise<boolean>;
}

export type OrderLine = {
  productId: string;
  slug: string;
  name: string;
  image: string;
  colour: string;
  size: string;
  unitPrice: number;
  quantity: number;
};

export type ShippingAddress = {
  fullName: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  district: string;
  postalCode?: string;
};

export type PaymentMethod = 'cod' | 'bank_transfer' | 'card';
export type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';

export type Order = {
  id: string;
  orderNumber: string;
  customerId: string | null;
  lines: OrderLine[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  shipping: ShippingAddress;
  paymentMethod: PaymentMethod;
  notes?: string;
  status: OrderStatus;
  createdAt: string;
};

export type NewOrder = Omit<Order, 'id' | 'orderNumber' | 'status' | 'createdAt'>;

export interface OrderService {
  createOrder(input: NewOrder): Promise<Order>;
  getOrder(id: string): Promise<Order | null>;
  listOrdersForCustomer(customerId: string): Promise<Order[]>;
}

export interface NewsletterService {
  subscribe(email: string): Promise<void>;
}

export type CategoryInfo = { id: string; slug: string; name: string };

export type HomepageSectionKey = 'new-arrivals' | 'best-sellers';

export type HomepageSection = {
  key: HomepageSectionKey;
  productIds: string[];
  sourceKind: 'curated' | 'fallback';
};

export interface CatalogService {
  listProducts(): Promise<Product[]>;
  listCategories(): Promise<CategoryInfo[]>;
  listHomepageSections(): Promise<HomepageSection[]>;
}
