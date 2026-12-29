create table job_offers (
    id uuid primary key,
    application_id uuid not null references applications(id) on delete cascade,
    employer_id uuid not null references users(id) on delete cascade,
    candidate_id uuid not null references users(id) on delete cascade,
    salary_amount numeric(14,2) not null check(salary_amount > 0),
    currency varchar(8) not null check(char_length(trim(currency)) between 3 and 8),
    start_date date not null,
    expires_at timestamptz not null,
    terms text,
    status varchar(16) not null check(status in ('PENDING','ACCEPTED','DECLINED','WITHDRAWN','EXPIRED')),
    candidate_note text,
    created_at timestamptz not null default now(),
    responded_at timestamptz
);
create index idx_job_offers_application on job_offers(application_id, created_at desc);
create unique index idx_job_offers_one_pending on job_offers(application_id) where status = 'PENDING';
