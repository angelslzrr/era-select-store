import { createClient } from '@supabase/supabase-js'

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL?.trim() || ''
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || ''

export const ADMIN_UID = '349a6e18-1f07-465c-b293-3e83f62f9880'
export const CATALOG_MEDIA_BUCKET = 'catalog-media'
export const CATEGORIES = ['Hogar', 'Tecnología', 'Moda', 'Accesorios', 'Novedades']

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)

export const supabase = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null
