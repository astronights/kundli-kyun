-- Shared matches. The body is locked in the sender's browser and the key is never sent here.
create table shares (
  id text primary key,
  body text not null check (length(body) <= 4096),
  -- SHA-256 of a code only the sender's browser has.
  delete_hash text not null,
  expires_at timestamptz not null
);
create index shares_expires_at on shares (expires_at);
