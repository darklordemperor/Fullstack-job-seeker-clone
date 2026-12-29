-- Composite and partial indexes for high-frequency hiring, inbox, search, and lifecycle queries.
create index if not exists idx_jobs_status_created_at
    on jobs(status, created_at desc);

create index if not exists idx_jobs_employer_status_expires
    on jobs(employer_id, status, expires_at)
    where expires_at is not null;

create index if not exists idx_applications_job_status_applied
    on applications(job_id, status, applied_at desc);

create index if not exists idx_applications_seeker_applied
    on applications(job_seeker_id, applied_at desc);

create index if not exists idx_notifications_recipient_unread_created
    on notifications(recipient_id, created_at desc, id desc)
    where read_at is null;

create index if not exists idx_saved_jobs_seeker_saved_at
    on saved_jobs(job_seeker_id, saved_at desc);
