import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://fwemzairinmocnppfqhq.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ3ZW16YWlyaW5tb2NucHBmcWhxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDAxOTE1ODksImV4cCI6MjA1NTc2Nz5ODl9.stub_anon_key';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    experimental: {
      passkey: true,
    },
  },
} as any);
