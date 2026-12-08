-- Transcripts are stored only. Remove the unused email columns if the
-- earlier transcript migration already created them.

do $$
begin
  if to_regclass('public.translation_session_transcripts') is null then
    return;
  end if;

  alter table public.translation_session_transcripts
    drop column if exists sent_to_email,
    drop column if exists email_sent_at;
end $$;
