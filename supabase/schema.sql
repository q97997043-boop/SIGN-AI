-- ═══════════════════════════════════════════════════════════════════
-- SIGN AI 2.0 — Supabase schema (run in the SQL editor; idempotent)
-- Enable: Authentication → Email (magic link). Anonymous sign-ins are
-- optional (only for anonymous history sync).
-- ═══════════════════════════════════════════════════════════════════

-- ── Users & roles ─────────────────────────────────────────────────
create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text,
  role       text not null default 'contributor' check (role in ('user', 'contributor', 'editor', 'admin')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, role)
  values (new.id, new.email, case when new.is_anonymous then 'user' else 'contributor' end)
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.current_role_name() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'user');
$$;

create or replace function public.is_admin() returns boolean
language sql stable as $$ select public.current_role_name() = 'admin' $$;

create or replace function public.is_editor() returns boolean
language sql stable as $$ select public.current_role_name() in ('editor', 'admin') $$;

-- ── Sources & licences ────────────────────────────────────────────
create table if not exists public.sources (
  id              text primary key,
  name            text not null,
  url             text,
  operator        text,
  license_finding text not null default '',
  reuse_status    text not null default 'unknown'
                  check (reuse_status in ('permitted', 'permission-required', 'not-permitted', 'unknown')),
  checked_at      date not null default current_date,
  notes           text
);

-- ── Dictionary entries ────────────────────────────────────────────
create table if not exists public.dictionary_entries (
  id                    text primary key check (id ~ '^[a-z0-9-]{1,60}$'),
  phrase                text not null,
  aliases               text[] not null default '{}',
  gloss                 text,
  meaning               text not null,
  context               text,
  category              text not null,
  kind                  text not null default 'word' check (kind in ('word', 'phrase', 'dactyl')),
  video_url             text,
  thumbnail_url         text,
  signer_name           text,
  signer_consent        boolean,
  source_id             text not null references public.sources (id),
  source_url            text,
  license_name          text not null,
  license_url           text,
  allows_redistribution boolean not null default false,
  allows_training       boolean not null default false,
  permission_ref        text,
  attribution           text not null default '',
  status                text not null default 'draft' check (status in ('draft', 'pending', 'verified', 'rejected')),
  verified_by           text,
  verified_at           date,
  variants              jsonb not null default '[]',
  created_by            uuid default auth.uid() references auth.users (id),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  -- A verified entry must carry full evidence (mirrors src/lib/dictionary/integrity.ts).
  constraint verified_requires_evidence check (
    status <> 'verified' or (
      video_url is not null and verified_by is not null and verified_at is not null
      and allows_redistribution and length(trim(attribution)) > 0 and length(trim(license_name)) > 0
      and coalesce(signer_consent, true)
      and (kind = 'dactyl' or length(trim(coalesce(gloss, ''))) > 0)
    )
  ),
  constraint signer_name_needs_consent check (signer_name is null or signer_consent)
);
create index if not exists dictionary_entries_status_idx on public.dictionary_entries (status);

-- Additional media per entry (variants, alternative takes, thumbnails).
create table if not exists public.sign_assets (
  id             uuid primary key default gen_random_uuid(),
  entry_id       text not null references public.dictionary_entries (id) on delete cascade,
  kind           text not null check (kind in ('video', 'thumbnail', 'variant')),
  storage_path   text,
  url            text,
  region         text,
  signer_name    text,
  signer_consent boolean not null default false,
  consent_ref    text,
  source_id      text references public.sources (id),
  license_name   text not null,
  created_at     timestamptz not null default now()
);

-- ── Phrase templates (translation mappings) ───────────────────────
create table if not exists public.phrase_templates (
  id              text primary key,
  patterns        text[] not null check (array_length(patterns, 1) > 0),
  gloss_sequence  text[] not null default '{}',
  phrase_entry_id text references public.dictionary_entries (id),
  status          text not null default 'draft' check (status in ('draft', 'pending', 'verified', 'rejected')),
  verified_by     text,
  verified_at     date,
  notes           text,
  updated_at      timestamptz not null default now(),
  constraint template_verified_requires_evidence check (
    status <> 'verified' or (verified_by is not null and verified_at is not null
      and (cardinality(gloss_sequence) > 0 or phrase_entry_id is not null))
  )
);

-- Only admins may publish; editors may draft. Enforced in the database too.
create or replace function public.guard_publish() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'verified' and (tg_op = 'INSERT' or old.status is distinct from 'verified') and not public.is_admin() then
    raise exception 'Only administrators can publish verified content';
  end if;
  if tg_table_name = 'phrase_templates' and new.status = 'verified' then
    if exists (
      select 1 from unnest(new.gloss_sequence) g(id)
      left join public.dictionary_entries e on e.id = g.id
      where e.id is null or e.status <> 'verified'
    ) then
      raise exception 'All glosses in a verified template must be verified entries';
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists guard_publish_entries on public.dictionary_entries;
create trigger guard_publish_entries before insert or update on public.dictionary_entries
  for each row execute function public.guard_publish();
drop trigger if exists guard_publish_templates on public.phrase_templates;
create trigger guard_publish_templates before insert or update on public.phrase_templates
  for each row execute function public.guard_publish();

-- ── Contributions ─────────────────────────────────────────────────
create table if not exists public.contributions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind        text not null check (kind in ('new-entry', 'correction', 'template')),
  payload     jsonb not null,
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewer    uuid references auth.users (id),
  review_note text,
  created_at  timestamptz not null default now()
);

create or replace function public.review_contribution(p_id uuid, p_status text, p_note text)
returns void language plpgsql security definer set search_path = public as $$
declare c public.contributions;
begin
  if not public.is_admin() then raise exception 'Only administrators can review contributions'; end if;
  if p_status not in ('approved', 'rejected') then raise exception 'Invalid status'; end if;
  update public.contributions set status = p_status, reviewer = auth.uid(), review_note = p_note
    where id = p_id and status = 'pending' returning * into c;
  if c.id is null then raise exception 'Contribution not found or already reviewed'; end if;
  -- Approved suggestions become DRAFT entries (never verified automatically).
  if p_status = 'approved' and c.kind = 'new-entry' then
    insert into public.sources (id, name, license_finding, reuse_status)
      values ('contributions', 'Foydalanuvchi takliflari', 'Taklif — video va litsenziya alohida tekshiriladi', 'unknown')
      on conflict (id) do nothing;
    insert into public.dictionary_entries (id, phrase, meaning, category, source_id, source_url, license_name, status)
    values (
      left(regexp_replace(lower(c.payload->>'phrase'), '[^a-z0-9]+', '-', 'g'), 50) || '-' || left(c.id::text, 6),
      c.payload->>'phrase', coalesce(c.payload->>'meaning', ''), 'asosiy', 'contributions',
      nullif(c.payload->>'sourceUrl', ''), 'Belgilanmagan', 'draft'
    );
  end if;
end $$;

-- ── Translation history (opt-in) ──────────────────────────────────
create table if not exists public.translation_history (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id   text not null,
  kind        text not null check (kind in ('sign-to-text', 'speech-to-sign', 'assistant')),
  input       text not null check (char_length(input) <= 4000),
  output      text not null check (char_length(output) <= 8000),
  engine      text not null,
  created_at  timestamptz not null default now(),
  unique (user_id, client_id)
);

-- ── Row Level Security ────────────────────────────────────────────
alter table public.profiles            enable row level security;
alter table public.sources             enable row level security;
alter table public.dictionary_entries  enable row level security;
alter table public.sign_assets         enable row level security;
alter table public.phrase_templates    enable row level security;
alter table public.contributions       enable row level security;
alter table public.translation_history enable row level security;

drop policy if exists "profiles: own or admin" on public.profiles;
create policy "profiles: own or admin" on public.profiles for select using (id = auth.uid() or public.is_admin());
drop policy if exists "profiles: admin updates roles" on public.profiles;
create policy "profiles: admin updates roles" on public.profiles for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "sources: public read" on public.sources;
create policy "sources: public read" on public.sources for select using (true);
drop policy if exists "sources: editors write" on public.sources;
create policy "sources: editors write" on public.sources for all using (public.is_editor()) with check (public.is_editor());

drop policy if exists "entries: public reads verified" on public.dictionary_entries;
create policy "entries: public reads verified" on public.dictionary_entries for select using (status = 'verified' or public.is_editor());
drop policy if exists "entries: editors write" on public.dictionary_entries;
create policy "entries: editors write" on public.dictionary_entries for insert with check (public.is_editor());
drop policy if exists "entries: editors update" on public.dictionary_entries;
create policy "entries: editors update" on public.dictionary_entries for update using (public.is_editor()) with check (public.is_editor());
drop policy if exists "entries: admins delete" on public.dictionary_entries;
create policy "entries: admins delete" on public.dictionary_entries for delete using (public.is_admin());

drop policy if exists "assets: read with entry" on public.sign_assets;
create policy "assets: read with entry" on public.sign_assets for select using (
  public.is_editor() or exists (select 1 from public.dictionary_entries e where e.id = entry_id and e.status = 'verified'));
drop policy if exists "assets: editors write" on public.sign_assets;
create policy "assets: editors write" on public.sign_assets for all using (public.is_editor()) with check (public.is_editor());

drop policy if exists "templates: public reads verified" on public.phrase_templates;
create policy "templates: public reads verified" on public.phrase_templates for select using (status = 'verified' or public.is_editor());
drop policy if exists "templates: editors write" on public.phrase_templates;
create policy "templates: editors write" on public.phrase_templates for all using (public.is_editor()) with check (public.is_editor());

drop policy if exists "contributions: own or editors read" on public.contributions;
create policy "contributions: own or editors read" on public.contributions for select using (user_id = auth.uid() or public.is_editor());
drop policy if exists "contributions: signed-in insert" on public.contributions;
create policy "contributions: signed-in insert" on public.contributions for insert
  with check (user_id = auth.uid() and status = 'pending' and public.current_role_name() <> 'user');

drop policy if exists "history: own select" on public.translation_history;
create policy "history: own select" on public.translation_history for select using (auth.uid() = user_id);
drop policy if exists "history: own insert" on public.translation_history;
create policy "history: own insert" on public.translation_history for insert with check (auth.uid() = user_id);
drop policy if exists "history: own delete" on public.translation_history;
create policy "history: own delete" on public.translation_history for delete using (auth.uid() = user_id);

-- ── Storage: verified sign videos ─────────────────────────────────
insert into storage.buckets (id, name, public) values ('sign-videos', 'sign-videos', true)
  on conflict (id) do nothing;
drop policy if exists "sign-videos: editors upload" on storage.objects;
create policy "sign-videos: editors upload" on storage.objects for insert
  with check (bucket_id = 'sign-videos' and public.is_editor());
drop policy if exists "sign-videos: editors modify" on storage.objects;
create policy "sign-videos: editors modify" on storage.objects for update using (bucket_id = 'sign-videos' and public.is_editor());
drop policy if exists "sign-videos: admins delete" on storage.objects;
create policy "sign-videos: admins delete" on storage.objects for delete using (bucket_id = 'sign-videos' and public.is_admin());

-- ── Seed researched sources (licence findings 2026-11-28) ─────────
insert into public.sources (id, name, url, operator, license_finding, reuse_status, checked_at, notes) values
  ('signai-worklist', 'SIGN AI ishchi roʻyxati', null, null, 'Ichki soʻzlar roʻyxati; video yoki gloss yoʻq.', 'permitted', '2026-11-28', null),
  ('imo-ishora-uz', 'imo-ishora.uz — UzSL platformasi', 'https://imo-ishora.uz/', '«SHAROIT PLYUS» nogironlar jamoat birlashmasi', '© 2026. Barcha huquqlar himoyalangan. Litsenziya/API topilmadi.', 'permission-required', '2026-11-28', 'Aloqa: imoishora.uz@gmail.com'),
  ('sharoitplus-uz', 'sharoitplus.uz', 'https://sharoitplus.uz/', null, 'Tekshiruvda sayt ochilmadi.', 'unknown', '2026-11-28', null),
  ('handex-uz', 'handex.uz', 'https://handex.uz/', null, 'Mazmunni oʻqib boʻlmadi.', 'unknown', '2026-11-28', null),
  ('remu-uz', 'Remu (remu.uz)', 'https://www.remu.uz/', null, '© 2026 Barcha huquqlar himoyalangan. API/ochiq litsenziya yoʻq.', 'permission-required', '2026-11-28', null),
  ('uzslr-isolated-dynamic', 'akkomron/uzslr-isolated-dynamic', 'https://github.com/akkomron/uzslr-isolated-dynamic', null, 'LICENSE fayli yoʻq; 50 belgi, PyTorch vaznlari.', 'permission-required', '2026-11-28', null)
on conflict (id) do nothing;
