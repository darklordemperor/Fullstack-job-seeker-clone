create table saved_job_notes (
    candidate_id uuid not null references users(id) on delete cascade,
    job_id uuid not null references jobs(id) on delete cascade,
    priority varchar(16) not null default 'MEDIUM' check(priority in ('HIGH','MEDIUM','LOW')),
    note varchar(1000) not null default '',
    updated_at timestamptz not null default now(),
    primary key (candidate_id, job_id)
);
