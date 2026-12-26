import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://qzqxujdjytkevmxzpuxr.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_5dOi9YZKiuNhy_1MEQKbdw_JZZr6Wyy';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});

export async function getCurrentUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error && error.name !== 'AuthSessionMissingError') throw error;
  return data.user || null;
}

export async function isAdmin() {
  const user = await getCurrentUser();
  if (!user) return false;
  const { data, error } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();
  if (error) throw error;
  return data.role === 'admin';
}
