import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://srrhbbsygrszptazqznx.supabase.co";

const supabaseKey = "sb_publishable_82_WX9i62uE8idFust86_A_1NYaS-j6";

export const supabase = createClient(supabaseUrl, supabaseKey);
