alter table jobs add column if not exists expires_at timestamptz;
create index if not exists idx_jobs_active_expires on jobs(expires_at) where status = 'ACTIVE' and expires_at is not null;
