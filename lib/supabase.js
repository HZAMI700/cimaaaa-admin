const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL || 'https://lodbfstqzscxxefbtkab.supabase.co';
const supabaseKey = process.env.SUPABASE_ANON_KEY || 'sb_publishable_GX4U2i8yc4BYmKkZ4prSIw_wKVAXZnS';

const supabase = createClient(supabaseUrl, supabaseKey);

module.exports = { supabase };
