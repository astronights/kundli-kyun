-- Texts that are not tied to one rule: couple comments, koota explanations, dasha themes.
create table texts (
  key text primary key,
  position integer not null,
  body text not null
);
