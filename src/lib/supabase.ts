import { createClient } from '@supabase/supabase-js'

export const supabaseUrl = 'https://juhufpegffsnjhjlpkkv.supabase.co'
export const supabaseKey = 'sb_publishable_ROJRNoKJN0_cMWME1nfZPw_C-H7UC-l'

export const supabase = createClient(supabaseUrl, supabaseKey)
