create table job_reports (
    id uuid primary key default gen_random_uuid(),
    job_id uuid not null references jobs(id) on delete cascade,
    reporter_id uuid not null references users(id) on delete cascade,
    reason varchar(32) not null check (reason in ('SPAM', 'SCAM', 'INACCURATE', 'OFFENSIVE', 'OTHER')),
    details varchar(1000),
    status varchar(24) not null default 'OPEN' check (status in ('OPEN', 'RESOLVED_CLOSED', 'DISMISSED')),
    resolution_note varchar(500),
    resolved_by uuid references users(id),
    created_at timestamptz not null default now(),
    resolved_at timestamptz,
    unique (job_id, reporter_id)
);

create index idx_job_reports_open_created
    on job_reports(created_at desc)
    where status = 'OPEN';
