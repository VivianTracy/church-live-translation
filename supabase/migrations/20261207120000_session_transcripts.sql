-- Keep sermon transcripts for sessions longer than 20 minutes.
-- Apply after 20260911010000_translation_session_duration.sql.
-- Lines are temporary. The saved copy is translation_session_transcripts.
-- No policies: the service role writes these, and the browser cannot read them.

create table if not exists public.translation_transcript_lines (
  id bigint generated always as identity primary key,
  session_event_id uuid not null references public.translation_session_events (id) on delete cascade,
  church_id uuid not null references public.churches (id) on delete cascade,
  track text not null,
  language_label text not null default '',
  body text not null,
  created_at timestamptz not null default now(),
  constraint translation_transcript_lines_track_len check (char_length(track) between 1 and 40),
  constraint translation_transcript_lines_body_len check (char_length(body) between 1 and 4000)
);

create index if not exists translation_transcript_lines_session_idx
  on public.translation_transcript_lines (session_event_id, id);

alter table public.translation_transcript_lines enable row level security;

create table if not exists public.translation_session_transcripts (
  id uuid primary key default gen_random_uuid(),
  session_event_id uuid not null unique references public.translation_session_events (id) on delete cascade,
  church_id uuid not null references public.churches (id) on delete cascade,
  duration_seconds integer not null,
  sent_to_email text,
  email_sent_at timestamptz,
  tracks jsonb not null,
  created_at timestamptz not null default now(),
  constraint translation_session_transcripts_duration_min check (duration_seconds > 1200)
);

alter table public.translation_session_transcripts enable row level security;
