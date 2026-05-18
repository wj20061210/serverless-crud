export interface Env {
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  CACHE_TTL: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  created_at: string;
  updated_at: string;
}
