-- ============================================================================
-- Patch: Explicit table grants for authenticated role & trimmed email matching
-- Idempotent — safe to run directly in Supabase SQL Editor.
-- ============================================================================

grant usage on schema public to authenticated;
grant select on table public.admin_profiles to authenticated;
grant select, insert, update, delete on table public.posts to authenticated;
grant select, insert, update, delete on table public.post_attachments to authenticated;
grant select, insert, update, delete on table public.maintenance_items to authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_profiles ap
    where ap.user_id = auth.uid()
      and lower(trim(ap.email)) = lower(trim(coalesce(auth.jwt() ->> 'email', '')))
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

drop policy if exists "admin_profiles_select_own" on public.admin_profiles;
create policy "admin_profiles_select_own"
on public.admin_profiles for select to authenticated
using (
  user_id = auth.uid()
  and lower(trim(email)) = lower(trim(coalesce(auth.jwt() ->> 'email', '')))
);
