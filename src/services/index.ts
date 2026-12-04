/**
 * Single place that decides which backend the storefront uses.
 * The built-in public URL and anon key (or VITE_SUPABASE_* overrides) run the
 * store on the dedicated project (pc_ tables). The localStorage demo in ./mock
 * is only used if those defaults are removed and the env vars are empty.
 */
import { isSupabaseConfigured } from '../lib/supabase';
import { localAuthService, localCatalogService, localNewsletterService, localOrderService } from './mock';
import { supabaseAuthService, supabaseCatalogService, supabaseNewsletterService, supabaseOrderService } from './supabase';
import type { AuthService, CatalogService, NewsletterService, OrderService } from './types';

export const isDemoBackend = !isSupabaseConfigured;

export const authService: AuthService = isSupabaseConfigured ? supabaseAuthService : localAuthService;
export const orderService: OrderService = isSupabaseConfigured ? supabaseOrderService : localOrderService;
export const newsletterService: NewsletterService = isSupabaseConfigured ? supabaseNewsletterService : localNewsletterService;
export const catalogService: CatalogService = isSupabaseConfigured ? supabaseCatalogService : localCatalogService;

export type * from './types';
