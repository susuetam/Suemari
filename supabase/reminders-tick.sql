create extension if not exists pg_cron;
create extension if not exists pg_net;
-- O segredo é criado à parte no Vault: select vault.create_secret('<valor>', 'suemari_cron_secret');
select cron.unschedule('suemari-reminders-tick') where exists (select 1 from cron.job where jobname = 'suemari-reminders-tick');
select cron.schedule('suemari-reminders-tick', '*/5 * * * *', $$
  select net.http_post(
    url := 'https://suemari.vercel.app/api/cron/reminders-tick',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'suemari_cron_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
$$);
