-- Da eseguire UNA volta nel SQL Editor di Supabase (progetto qbjqxtwbrpskkmzlcrgg).
-- Rende i dati privati: senza login non si legge né si scrive niente, nemmeno con la chiave dell'app.
-- Si può rieseguire senza danni.

begin;

-- 1) updated_at aggiornato dal server a ogni modifica (serve all'app per scaricare solo le novità)
create or replace function public.tocca_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists tocca_updated_at on public.clienti;
create trigger tocca_updated_at before insert or update on public.clienti
  for each row execute function public.tocca_updated_at();

drop trigger if exists tocca_updated_at on public.appuntamenti;
create trigger tocca_updated_at before insert or update on public.appuntamenti
  for each row execute function public.tocca_updated_at();

alter table public.clienti      alter column updated_at set default now(), alter column deleted set default false;
alter table public.appuntamenti alter column updated_at set default now(), alter column deleted set default false;
update public.clienti      set deleted = false where deleted is null;
update public.appuntamenti set deleted = false where deleted is null;
alter table public.clienti      alter column deleted set not null;
alter table public.appuntamenti alter column deleted set not null;

create index if not exists clienti_updated_at      on public.clienti (updated_at);
create index if not exists appuntamenti_updated_at on public.appuntamenti (updated_at);

-- 2) nome unico solo tra i clienti NON cancellati (così un cliente cancellato si può ricreare)
do $$
declare c record;
begin
  for c in
    select con.conname from pg_constraint con
    where con.conrelid = 'public.clienti'::regclass and con.contype = 'u'
  loop
    execute format('alter table public.clienti drop constraint %I', c.conname);
  end loop;
  for c in
    select indexname as conname from pg_indexes
    where schemaname = 'public' and tablename = 'clienti'
      and indexdef ilike 'create unique index%nomeNorm%' and indexname <> 'clienti_nomenorm_vivi'
  loop
    execute format('drop index public.%I', c.conname);
  end loop;
end $$;
drop index if exists public.clienti_nomenorm_vivi;
create unique index clienti_nomenorm_vivi on public.clienti ("nomeNorm") where not deleted;

-- 3) accesso solo per gli utenti collegati (tu e Muse). Tolgo tutte le regole vecchie (anche quelle "anon").
alter table public.clienti      enable row level security;
alter table public.appuntamenti enable row level security;

do $$
declare p record;
begin
  for p in
    select tablename, policyname from pg_policies
    where schemaname = 'public' and tablename in ('clienti', 'appuntamenti')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

create policy "solo utenti collegati" on public.clienti
  for all to authenticated using (true) with check (true);
create policy "solo utenti collegati" on public.appuntamenti
  for all to authenticated using (true) with check (true);

-- 4) niente accesso anonimo e mai cancellazioni fisiche (si usa deleted = true)
revoke all on public.clienti, public.appuntamenti from anon;
revoke delete, truncate on public.clienti, public.appuntamenti from authenticated;
grant select, insert, update on public.clienti, public.appuntamenti to authenticated;

-- 5) Viste leggibili per guardare i dati dal Table Editor di Supabase
--    (nome del cliente invece dell'id, data e ora italiane, euro). Rispettano le stesse regole (security_invoker).
create or replace view public.vista_appuntamenti with (security_invoker = true) as
select
  to_char(to_timestamp(a.inizio / 1000.0) at time zone 'Europe/Rome', 'YYYY-MM-DD HH24:MI') as quando,
  c.nome as cliente,
  a.stato,
  case when a."importoCent" is null then null else a."importoCent" / 100.0 end as euro,
  a.metodo,
  a.stimato,
  a.id
from public.appuntamenti a
join public.clienti c on c.id = a."clienteId"
where not a.deleted
order by a.inizio desc;

create or replace view public.vista_clienti with (security_invoker = true) as
select
  c.nome as cliente,
  count(a.id) filter (where a.stato = 'completato') as tagli,
  coalesce(sum(a."importoCent") filter (where a.stato = 'completato'), 0) / 100.0 as euro_totali,
  to_char(to_timestamp(max(a.inizio) filter (where a.stato = 'completato') / 1000.0) at time zone 'Europe/Rome', 'YYYY-MM-DD') as ultima_visita,
  c.note,
  c.id
from public.clienti c
left join public.appuntamenti a on a."clienteId" = c.id and not a.deleted
where not c.deleted
group by c.id, c.nome, c.note
order by tagli desc, c.nome;

revoke all on public.vista_appuntamenti, public.vista_clienti from anon;
grant select on public.vista_appuntamenti, public.vista_clienti to authenticated;

commit;

-- Controllo finale: deve mostrare 2 righe "solo utenti collegati"
select tablename, policyname, roles from pg_policies
where schemaname = 'public' and tablename in ('clienti', 'appuntamenti');
