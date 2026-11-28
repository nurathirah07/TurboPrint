-- Lets the server-side "secret key" (the service_role) read and write products and categories.
-- Newer Supabase projects don't grant new tables to any role automatically, so even the admin
-- key got "permission denied for table products" when bulk-importing the catalogue.
-- The secret key is only ever used on the owner's own computer or server, never in the browser,
-- and Row Level Security still protects the public website exactly as before.
grant select, insert, update, delete on public.products, public.categories to service_role;
