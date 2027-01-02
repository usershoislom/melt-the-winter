-- Support server of "Melt the winter". Run once, and again after every change: every statement may be repeated.
-- Everything lives in its own schema, which the automatic web interface of Supabase does not show to anybody.
-- No names, photos, codes or PINs of children are kept here. Parents' own words (rewards, goals) stay on the device too.
create schema if not exists melt;
revoke all on schema melt from public;

-- A family is the account of one parent: one e-mail address, its children and its devices. Until the parent answers the letter only the address is kept.
create table if not exists melt.family (
  id bigint generated always as identity primary key,
  code text not null unique,                       -- the number a parent sees in the game and can tell support
  email text not null,
  consent text not null default 'asked' check (consent in ('asked', 'yes')),
  asked_at timestamptz not null default now(),
  agreed_at timestamptz,
  terms text not null default '',                  -- which wording of the notice the parent agreed to
  lang text not null default 'en',
  place text not null default 'web',               -- web, android, ios
  ver text not null default '',
  device jsonb not null default '{}',
  owned int[] not null default '{}',               -- islands that are open to the family
  flags text[] not null default '{}',              -- what looks wrong, see inspect() in core.js
  tags text[] not null default '{}',               -- words of the support team
  seen_at timestamptz not null default now(),
  made_up boolean not null default false           -- a family for trying things out, left out of the figures
);
create index if not exists family_seen on melt.family (seen_at desc);
create index if not exists family_email on melt.family (email);
-- One account per address. Made-up families and addresses that were not confirmed do not count.
create unique index if not exists family_one on melt.family (email) where consent = 'yes' and not made_up;

-- The devices that are signed in to the account. Each has a key of its own, so one can be signed out without the others.
create table if not exists melt.device (
  id bigint generated always as identity primary key,
  family bigint not null references melt.family on delete cascade,
  secret text not null unique,                     -- sha-256 of the key kept on the device
  place text not null default 'web', ver text not null default '', info jsonb not null default '{}',
  made_at timestamptz not null default now(), seen_at timestamptz not null default now()
);
create index if not exists device_family on melt.device (family);
-- Up to January 2027 a family was one device and kept the key itself.
do $$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'melt' and table_name = 'family' and column_name = 'secret') then
    insert into melt.device (family, secret, place, ver, info, seen_at) select id, secret, place, ver, device, seen_at from melt.family on conflict do nothing;
    alter table melt.family drop column secret;
  end if;
end $$;

create table if not exists melt.child (
  family bigint not null references melt.family on delete cascade,
  id int not null,
  age int not null default 7,
  state jsonb not null default '{}',
  home jsonb,
  since timestamptz not null default now(),
  at timestamptz not null default now(),
  gone_at timestamptz,                             -- the parent deleted the profile; kept for 30 days in case of a mistake
  rev int not null default 1,                      -- grows with every save that is taken: this way a device knows that another one has played
  dev bigint,                                      -- the device it came from
  primary key (family, id)
);
alter table melt.child add column if not exists rev int not null default 1;
alter table melt.child add column if not exists dev bigint;

-- Earlier saves, to go back to.
create table if not exists melt.snap (
  id bigint generated always as identity primary key,
  family bigint not null, child int not null,
  at timestamptz not null default now(),
  why text not null,                               -- time, island, before (a fix), drop, other (two devices played at once)
  state jsonb not null, home jsonb,
  foreign key (family, child) references melt.child on delete cascade
);
create index if not exists snap_child on melt.snap (family, child, at desc);

-- What happened, in order: starts, cleared islands, learned skills, repairs.
create table if not exists melt.event (
  id bigint generated always as identity primary key,
  family bigint not null references melt.family on delete cascade,
  child int, kind text not null, data jsonb not null default '{}', at timestamptz not null default now()
);
create index if not exists event_family on melt.event (family, at desc);
create index if not exists event_kind on melt.event (kind, at);

-- One line per child and day, and one per child, day and kind of task.
create table if not exists melt.day (
  family bigint not null, child int not null, d date not null, secs int not null default 0, jobs int not null default 0,
  primary key (family, child, d), foreign key (family, child) references melt.child on delete cascade
);
create index if not exists day_d on melt.day (d);
create table if not exists melt.task (
  family bigint not null, child int not null, d date not null, k text not null, n int not null, ok int not null, secs int not null,
  primary key (family, child, d, k), foreign key (family, child) references melt.child on delete cascade
);

-- Errors: one issue for all that look the same, and every time it happened.
create table if not exists melt.issue (
  id bigint generated always as identity primary key,
  mark text not null unique, message text not null, place text not null default '',
  status text not null default 'new' check (status in ('new', 'work', 'fixed', 'ignore')),
  fixed_in text not null default '', note text not null default '',
  n int not null default 0, first_at timestamptz not null default now(), last_at timestamptz not null default now()
);
create table if not exists melt.crash (
  id bigint generated always as identity primary key,
  issue bigint not null references melt.issue on delete cascade,
  family bigint not null references melt.family on delete cascade,
  at timestamptz not null default now(), ver text not null default '', place text not null default '',
  stack text not null default '', trail jsonb not null default '[]', device jsonb not null default '{}', n int not null default 1
);
create index if not exists crash_issue on melt.crash (issue, at desc);
create index if not exists crash_family on melt.crash (family, at desc);

-- Repairs: wait here until the game fetches them, and say how it went.
create table if not exists melt.fix (
  id bigint generated always as identity primary key,
  family bigint not null references melt.family on delete cascade,
  child int, op text not null, args jsonb not null default '{}', reason text not null default '',
  state text not null default 'wait' check (state in ('wait', 'done', 'failed', 'off')),
  why text not null default '', by text not null, made_at timestamptz not null default now(), done_at timestamptz,
  snap bigint, batch text not null default ''
);
alter table melt.fix add column if not exists device bigint references melt.device on delete set null;   -- for one device only
create index if not exists fix_family on melt.fix (family, id desc);

-- Letters between a parent and support.
create table if not exists melt.ticket (
  id bigint generated always as identity primary key,
  family bigint not null references melt.family on delete cascade,
  about text not null default 'other', status text not null default 'open' check (status in ('open', 'answered', 'closed')),
  made_at timestamptz not null default now(), last_at timestamptz not null default now(), answered_at timestamptz, rated int
);
create index if not exists ticket_status on melt.ticket (status, last_at desc);
create table if not exists melt.letter (
  id bigint generated always as identity primary key,
  ticket bigint not null references melt.ticket on delete cascade,
  from_us boolean not null, by text not null default '', text text not null, at timestamptz not null default now(), read_at timestamptz
);
create index if not exists letter_ticket on melt.letter (ticket, id);
create table if not exists melt.note (
  id bigint generated always as identity primary key,
  family bigint not null references melt.family on delete cascade,
  by text not null, text text not null, at timestamptz not null default now()
);

-- The team. Who did what stays for two years, without data of children.
create table if not exists melt.staff (
  id bigint generated always as identity primary key,
  login text not null unique, pass text not null, otp text not null, otp_step bigint not null default 0,
  role text not null check (role in ('owner', 'support', 'viewer')), off boolean not null default false, made_at timestamptz not null default now(), last_at timestamptz
);
create table if not exists melt.session (
  hash text primary key, staff bigint not null references melt.staff on delete cascade, made_at timestamptz not null default now(), used_at timestamptz not null default now()
);
create table if not exists melt.audit (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(), by text not null, act text not null, family text not null default '', data jsonb not null default '{}'
);
create index if not exists audit_at on melt.audit (at desc);

create table if not exists melt.token (hash text primary key, family bigint not null references melt.family on delete cascade, kind text not null, till timestamptz not null, tries int not null default 0);
create table if not exists melt.config (k text primary key, v jsonb not null);
create table if not exists melt.outbox (
  id bigint generated always as identity primary key,
  way text not null, to_ text not null default '', title text not null default '', body text not null, due timestamptz not null default now(),
  sent_at timestamptz, tries int not null default 0, error text not null default '', family bigint references melt.family on delete cascade
);
create index if not exists outbox_due on melt.outbox (due) where sent_at is null;
create table if not exists melt.brake (k text primary key, n int not null, till timestamptz not null);
create index if not exists fix_device on melt.fix (device);
create index if not exists note_family on melt.note (family);
create index if not exists ticket_family on melt.ticket (family);
create index if not exists token_family on melt.token (family);
create index if not exists outbox_family on melt.outbox (family);
create index if not exists session_staff on melt.session (staff);

-- The shop of islands. Every saved version stays: the newest counts, an older one can be brought back.
create table if not exists melt.shop (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(), by text not null, note text not null default '', v jsonb not null
);
-- The products in Google Play: what should stand there and what does.
create table if not exists melt.play (
  sku text primary key, want jsonb not null, done jsonb, at timestamptz, by text not null default '', error text not null default '', tries int not null default 0, due timestamptz not null default now()
);
-- Gift codes. A use keeps only a mark of a random word, never who used it.
create table if not exists melt.gift (
  id bigint generated always as identity primary key,
  code text not null unique, what jsonb not null, uses int not null default 1, till timestamptz, note text not null default '', by text not null, at timestamptz not null default now(), off boolean not null default false
);
create table if not exists melt.gift_use (gift bigint not null references melt.gift on delete cascade, mark text not null, at timestamptz not null default now(), primary key (gift, mark));
-- How the purchases go: sums of a day for every step, set, error and version of the app. No row stands for a person.
create table if not exists melt.step (
  d date not null, s text not null, k text not null default '', c int not null default 0, ver text not null, n int not null, last timestamptz not null default now(), primary key (d, s, k, c, ver)
);

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'melt' loop execute format('alter table melt.%I enable row level security', t); end loop;
end $$;
