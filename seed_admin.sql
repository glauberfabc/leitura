-- INSTRUCTIONS:
-- 1. Sign up a user in the App or Supabase Dashboard (e.g. gladney@example.com)
-- 2. Retrieve their User ID (UUID) from the Auth table.
-- 3. Replace 'USER_UUID_HERE' with their actual ID below.
-- 4. Run this script in Supabase SQL Editor.

INSERT INTO public.profiles (id, full_name, role)
VALUES ('USER_UUID_HERE', 'Super Admin User', 'super_admin')
ON CONFLICT (id) DO UPDATE
SET role = 'super_admin';
