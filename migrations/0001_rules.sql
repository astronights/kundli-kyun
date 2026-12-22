-- Rules, themes and calibration.
create table themes (
  id text primary key,
  position integer not null,
  name text not null,
  high text not null,
  mid text not null,
  low text not null
);
create table rules (
  id text primary key,
  position integer not null,
  theme text not null references themes (id) deferrable initially deferred,
  "when" jsonb not null,
  points integer not null check (points <> 0),
  because jsonb not null,
  source jsonb,
  status text not null check (status in ('unverified', 'sourced', 'reviewed')),
  reviewed_by text,
  check (status <> 'sourced' or source is not null),
  check (status <> 'reviewed' or reviewed_by is not null)
);
-- Share of random births at each score. Always replaced together with the rules.
create table calibration (
  mode text not null check (mode in ('full', 'moon')),
  theme text not null references themes (id) deferrable initially deferred,
  shares jsonb not null,
  primary key (mode, theme)
);
