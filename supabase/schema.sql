-- =====================================================================
-- Suemari — estrutura no Supabase (rode uma vez: SQL Editor → New query → Run)
-- Os dados do casal ficam numa linha JSON versionada. A tabela NÃO é acessível
-- pela API pública: só pelas funções abaixo, que exigem o segredo SUEMARI_DB_SECRET.
-- =====================================================================
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.suemari_store (
  id          text primary key,
  data        jsonb not null,
  version     bigint not null default 0,
  updated_at  timestamptz not null default now()
);
alter table public.suemari_store enable row level security;
revoke all on table public.suemari_store from anon, authenticated;

create table if not exists public.suemari_secret (
  id           int primary key default 1 check (id = 1),
  secret_hash  text not null
);
alter table public.suemari_secret enable row level security;
revoke all on table public.suemari_secret from anon, authenticated;

create or replace function public.suemari_check(p_secret text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_secret is null or length(p_secret) < 16 or not exists (
    select 1 from public.suemari_secret
    where secret_hash = encode(extensions.digest(p_secret, 'sha256'), 'hex')
  ) then
    raise exception 'acesso negado' using errcode = '42501';
  end if;
end $$;

create or replace function public.suemari_read(p_secret text, p_id text)
returns table (data jsonb, version bigint)
language plpgsql security definer set search_path = '' as $$
begin
  perform public.suemari_check(p_secret);
  return query select s.data, s.version from public.suemari_store s where s.id = p_id;
end $$;

create or replace function public.suemari_init(p_secret text, p_id text, p_data jsonb, p_version bigint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.suemari_check(p_secret);
  insert into public.suemari_store (id, data, version) values (p_id, p_data, p_version)
  on conflict (id) do nothing;
end $$;

-- Grava só se ninguém gravou antes (versão esperada). Devolve a nova versão ou NULL (conflito).
create or replace function public.suemari_write(p_secret text, p_id text, p_data jsonb, p_expected bigint)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v bigint;
begin
  perform public.suemari_check(p_secret);
  update public.suemari_store
     set data = p_data, version = p_expected + 1, updated_at = now()
   where id = p_id and version = p_expected
  returning version into v;
  return v;
end $$;

revoke all on function public.suemari_check(text) from public, anon, authenticated;
revoke all on function public.suemari_read(text, text) from public;
revoke all on function public.suemari_init(text, text, jsonb, bigint) from public;
revoke all on function public.suemari_write(text, text, jsonb, bigint) from public;
-- só o papel anon (a chave publishable usada pelo servidor); usuários do Supabase Auth não precisam
grant execute on function public.suemari_read(text, text) to anon;
grant execute on function public.suemari_init(text, text, jsonb, bigint) to anon;
grant execute on function public.suemari_write(text, text, jsonb, bigint) to anon;

-- Por fim, registre o SEU segredo (troque o texto abaixo por um segredo longo e aleatório,
-- e use exatamente o mesmo valor na variável SUEMARI_DB_SECRET da hospedagem):
-- insert into public.suemari_secret (id, secret_hash)
-- values (1, encode(extensions.digest('COLE-AQUI-SEU-SEGREDO-LONGO', 'sha256'), 'hex'))
-- on conflict (id) do update set secret_hash = excluded.secret_hash;
