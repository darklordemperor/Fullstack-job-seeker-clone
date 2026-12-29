-- Consent is read from current settings on every employer discovery query.
create index idx_job_seeker_settings_discoverable on job_seeker_settings(user_id) where discoverable;
