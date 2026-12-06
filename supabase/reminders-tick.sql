create extension if not exists pg_cron;
create extension if not exists pg_net;
-- O segredo é criado à parte no Vault: select vault.create_secret('<valor>', 'suemari_cron_secret');
create or replace function public.suemari_cron_ok(p_secret text, p_cron text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v text;
begin
  perform public.suemari_check(p_secret);
  select decrypted_secret into v from vault.decrypted_secrets where name = 'suemari_cron_secret' limit 1;
  return v is not null and p_cron is not null and length(p_cron) >= 32 and p_cron = v;
end $$;
revoke all on function public.suemari_cron_ok(text, text) from public, anon, authenticated;
grant execute on function public.suemari_cron_ok(text, text) to anon;

select cron.unschedule('suemari-reminders-tick') where exists (select 1 from cron.job where jobname = 'suemari-reminders-tick');
select cron.schedule('suemari-reminders-tick', '*/5 * * * *', $$
  select net.http_post(
    url := 'https://suemari.vercel.app/api/cron/reminders-tick',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'suemari_cron_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
$$);
