/**
 * Single place that decides which backend the storefront uses.
 * With VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY set, everything runs on the
 * shared Supabase project (pc_ tables). Without them it falls back to the
 * localStorage demo backend in ./mock.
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
