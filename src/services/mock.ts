/**
 * DEMO BACKEND: localStorage implementation of the service contracts.
 * Nothing leaves the browser. Passwords are hashed with SHA-256 only to avoid
 * storing them in plain text in localStorage; this is NOT real security and
 * must be replaced by Supabase Auth (or similar) before going live.
 */
import type { AuthService, Customer, NewsletterService, NewOrder, Order, OrderService } from './types';

const USERS_KEY = 'pc-demo-users-v1';
const SESSION_KEY = 'pc-demo-session-v1';
const ORDERS_KEY = 'pc-demo-orders-v1';
const NEWSLETTER_KEY = 'pc-demo-newsletter-v1';
const SEEDED_KEY = 'pc-demo-admin-seeded-v1';

type StoredUser = Customer & { passwordHash: string };

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

function uid(prefix: string) {
  const rand = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2);
  return `${prefix}_${rand.replace(/-/g, '').slice(0, 16)}`;
}

async function hash(text: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  return btoa(text);
}

const strip = ({ passwordHash: _ph, ...c }: StoredUser): Customer => {
  void _ph;
  return c;
};

const delay = (ms = 250) => new Promise((r) => setTimeout(r, ms));

function seedDemoAdminData() {
  if (typeof window === 'undefined') return;
  if (read<string | null>(SEEDED_KEY, null) === '1') return;

  const users = read<StoredUser[]>(USERS_KEY, []);
  if (users.length === 0) {
    const now = Date.now();
    const seededUsers: StoredUser[] = [
      { id: 'cus_demo_1', email: 'nimal@primeclothing.lk', fullName: 'Nimal Perera', phone: '0771234567', createdAt: new Date(now - 864000000).toISOString(), passwordHash: 'demo' },
      { id: 'cus_demo_2', email: 'sadee@primeclothing.lk', fullName: 'Sadee Fernando', phone: '0719988776', createdAt: new Date(now - 604800000).toISOString(), passwordHash: 'demo' },
      { id: 'cus_demo_3', email: 'ravi@primeclothing.lk', fullName: 'Ravi de Silva', phone: '0764567890', createdAt: new Date(now - 172800000).toISOString(), passwordHash: 'demo' },
    ];
    write(USERS_KEY, seededUsers);
  }

  const orders = read<Order[]>(ORDERS_KEY, []);
  if (orders.length === 0) {
    const seededOrders: Order[] = [
      {
        id: 'ord_demo_1',
        orderNumber: 'PC102341',
        customerId: 'cus_demo_1',
        lines: [
          {
            productId: 'prd_kevlar-riding-jeans',
            slug: 'kevlar-riding-jeans',
            name: 'Kevlar Riding Jeans',
            image: '/products/kevlar-riding-jeans/1.webp',
            colour: 'Black',
            size: 'L',
            unitPrice: 19950,
            quantity: 1,
          },
        ],
        subtotal: 19950,
        deliveryFee: 0,
        total: 19950,
        shipping: {
          fullName: 'Nimal Perera',
          email: 'nimal@primeclothing.lk',
          phone: '0771234567',
          addressLine1: 'No. 45, Galle Road',
          city: 'Colombo',
          district: 'Colombo',
        },
        paymentMethod: 'bank_transfer',
        notes: 'Please call before delivery.',
        status: 'confirmed',
        createdAt: new Date(Date.now() - 43200000).toISOString(),
      },
      {
        id: 'ord_demo_2',
        orderNumber: 'PC102417',
        customerId: 'cus_demo_2',
        lines: [
          {
            productId: 'prd_prime-core-tee-black',
            slug: 'prime-core-tee-black',
            name: 'Prime Core Tee',
            image: '/products/prime-core-tee-black/1.webp',
            colour: 'Black',
            size: 'M',
            unitPrice: 5500,
            quantity: 2,
          },
        ],
        subtotal: 11000,
        deliveryFee: 450,
        total: 11450,
        shipping: {
          fullName: 'Sadee Fernando',
          email: 'sadee@primeclothing.lk',
          phone: '0719988776',
          addressLine1: 'No. 12, Temple Street',
          city: 'Negombo',
          district: 'Gampaha',
        },
        paymentMethod: 'whatsapp',
        status: 'pending',
        createdAt: new Date(Date.now() - 9600000).toISOString(),
      },
      {
        id: 'ord_demo_3',
        orderNumber: 'PC102433',
        customerId: 'cus_demo_3',
        lines: [
          {
            productId: 'prd_prime-leather-riding-jacket',
            slug: 'prime-leather-riding-jacket',
            name: 'Prime Leather Riding Jacket',
            image: '/products/prime-leather-riding-jacket/1.webp',
            colour: 'Black',
            size: 'XL',
            unitPrice: 48500,
            quantity: 1,
          },
        ],
        subtotal: 48500,
        deliveryFee: 0,
        total: 48500,
        shipping: {
          fullName: 'Ravi de Silva',
          email: 'ravi@primeclothing.lk',
          phone: '0764567890',
          addressLine1: 'No. 81, Main Street',
          city: 'Kandy',
          district: 'Kandy',
        },
        paymentMethod: 'bank_transfer',
        status: 'shipped',
        createdAt: new Date(Date.now() - 172800000).toISOString(),
      },
    ];
    write(ORDERS_KEY, seededOrders);
  }

  write(SEEDED_KEY, '1');
}

class LocalAuthService implements AuthService {
  private listeners = new Set<(c: Customer | null) => void>();

  private emit(c: Customer | null) {
    this.listeners.forEach((l) => l(c));
  }

  async getCurrentCustomer() {
    const id = read<string | null>(SESSION_KEY, null);
    if (!id) return null;
    const user = read<StoredUser[]>(USERS_KEY, []).find((u) => u.id === id);
    return user ? strip(user) : null;
  }

  async signIn(email: string, password: string) {
    await delay();
    const users = read<StoredUser[]>(USERS_KEY, []);
    const user = users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user || user.passwordHash !== (await hash(password))) {
      return { customer: null, error: 'Incorrect email or password.' };
    }
    write(SESSION_KEY, user.id);
    const c = strip(user);
    this.emit(c);
    return { customer: c, error: null };
  }

  async signUp({ email, password, fullName }: { email: string; password: string; fullName: string }) {
    await delay();
    const users = read<StoredUser[]>(USERS_KEY, []);
    const normalised = email.trim().toLowerCase();
    if (users.some((u) => u.email.toLowerCase() === normalised)) {
      return { customer: null, error: 'An account with this email already exists. Try signing in.' };
    }
    if (password.length < 6) return { customer: null, error: 'Password must be at least 6 characters.' };
    const user: StoredUser = {
      id: uid('cus'),
      email: normalised,
      fullName: fullName.trim(),
      createdAt: new Date().toISOString(),
      passwordHash: await hash(password),
    };
    write(USERS_KEY, [...users, user]);
    write(SESSION_KEY, user.id);
    const c = strip(user);
    this.emit(c);
    return { customer: c, error: null };
  }

  async signOut() {
    localStorage.removeItem(SESSION_KEY);
    this.emit(null);
  }

  async updateProfile(id: string, patch: Partial<Pick<Customer, 'fullName' | 'phone'>>) {
    await delay(150);
    const users = read<StoredUser[]>(USERS_KEY, []);
    const idx = users.findIndex((u) => u.id === id);
    if (idx < 0) return { customer: null, error: 'Account not found.' };
    users[idx] = { ...users[idx], ...patch };
    write(USERS_KEY, users);
    const c = strip(users[idx]);
    this.emit(c);
    return { customer: c, error: null };
  }

  async createCustomer(input: { fullName: string; email: string; phone?: string }) {
    await delay(160);
    const users = read<StoredUser[]>(USERS_KEY, []);
    const normalised = input.email.trim().toLowerCase();
    if (users.some((u) => u.email.toLowerCase() === normalised)) {
      return { customer: null, error: 'An account with this email already exists.' };
    }
    const user: StoredUser = {
      id: uid('cus'),
      email: normalised,
      fullName: input.fullName.trim(),
      phone: input.phone?.trim() || undefined,
      createdAt: new Date().toISOString(),
      passwordHash: 'admin_created',
    };
    write(USERS_KEY, [user, ...users]);
    return { customer: strip(user), error: null };
  }

  async deleteCustomer(id: string) {
    await delay(120);
    const users = read<StoredUser[]>(USERS_KEY, []);
    const next = users.filter((u) => u.id !== id);
    if (next.length === users.length) return false;
    write(USERS_KEY, next);
    const session = read<string | null>(SESSION_KEY, null);
    if (session === id) {
      localStorage.removeItem(SESSION_KEY);
      this.emit(null);
    }
    return true;
  }

  async listCustomers() {
    await delay(120);
    return read<StoredUser[]>(USERS_KEY, []).map(strip);
  }

  onChange(listener: (c: Customer | null) => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

class LocalOrderService implements OrderService {
  async createOrder(input: NewOrder): Promise<Order> {
    await delay(500);
    const orders = read<Order[]>(ORDERS_KEY, []);
    const order: Order = {
      ...input,
      id: uid('ord'),
      orderNumber: `PC${String(Date.now()).slice(-6)}`,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    write(ORDERS_KEY, [order, ...orders]);
    return order;
  }

  async getOrder(id: string) {
    return read<Order[]>(ORDERS_KEY, []).find((o) => o.id === id) ?? null;
  }

  async listOrdersForCustomer(customerId: string) {
    return read<Order[]>(ORDERS_KEY, []).filter((o) => o.customerId === customerId);
  }

  async listAllOrders() {
    await delay(150);
    return read<Order[]>(ORDERS_KEY, []);
  }

  async updateOrderStatus(id: string, status: Order['status']) {
    await delay(150);
    const orders = read<Order[]>(ORDERS_KEY, []);
    const idx = orders.findIndex((o) => o.id === id);
    if (idx < 0) return null;
    orders[idx] = { ...orders[idx], status };
    write(ORDERS_KEY, orders);
    return orders[idx];
  }

  async updateOrder(id: string, patch: Partial<Pick<Order, 'shipping' | 'paymentMethod' | 'notes'>>) {
    await delay(170);
    const orders = read<Order[]>(ORDERS_KEY, []);
    const idx = orders.findIndex((o) => o.id === id);
    if (idx < 0) return null;
    orders[idx] = { ...orders[idx], ...patch };
    write(ORDERS_KEY, orders);
    return orders[idx];
  }

  async deleteOrder(id: string) {
    await delay(120);
    const orders = read<Order[]>(ORDERS_KEY, []);
    const next = orders.filter((o) => o.id !== id);
    if (next.length === orders.length) return false;
    write(ORDERS_KEY, next);
    return true;
  }
}

class LocalNewsletterService implements NewsletterService {
  async subscribe(email: string) {
    await delay(300);
    const list = read<string[]>(NEWSLETTER_KEY, []);
    if (!list.includes(email)) write(NEWSLETTER_KEY, [...list, email]);
  }
}

export const localAuthService = new LocalAuthService();
export const localOrderService = new LocalOrderService();
export const localNewsletterService = new LocalNewsletterService();

seedDemoAdminData();
