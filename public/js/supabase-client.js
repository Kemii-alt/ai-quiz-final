// Thay hai giá trị bên dưới bằng thông tin trong Supabase
const SUPABASE_URL = 'https://mhkiocztvuxfywdrjnnh.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_R7pmyu4_oiE8FciGHEuL7w_gYb4eo3W';

window.supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);