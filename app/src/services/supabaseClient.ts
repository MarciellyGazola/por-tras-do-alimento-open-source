import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// `import.meta.env` só existe sob o Vite (build/dev); sob `tsx --test`
// (Node) ele é undefined — o `?.` mantém o fallback "não configurado"
// (supabase null) em vez de quebrar a importação do módulo.
const supabaseUrl = (import.meta.env?.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const supabaseAnonKey =
  (import.meta.env?.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null;

export const STORAGE_BUCKET_ANEXOS = 'anexos';
export const STORAGE_BUCKET_EXIGENCIAS = 'exigencias';
