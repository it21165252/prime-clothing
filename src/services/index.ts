/**
 * Single place that decides which backend the storefront and admin use.
 * With VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY set, everything runs on the dedicated
 * Prime Clothing Supabase project. Without them the localStorage demo backend is used.
 */
import { isSupabaseConfigured } from '../lib/supabase';
import { localAuthService, localNewsletterService, localOrderService } from './mock';
import { supabaseAuthService, supabaseNewsletterService, supabaseOrderService } from './supabase';
import type { AuthService, NewsletterService, OrderService } from './types';

export const isDemoBackend = !isSupabaseConfigured;

export const authService: AuthService = isSupabaseConfigured ? supabaseAuthService : localAuthService;
export const orderService: OrderService = isSupabaseConfigured ? supabaseOrderService : localOrderService;
export const newsletterService: NewsletterService = isSupabaseConfigured ? supabaseNewsletterService : localNewsletterService;

export type * from './types';
