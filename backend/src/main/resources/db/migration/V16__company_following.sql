-- Following is private and email is not implicitly enabled.
create table company_follows (
    candidate_id uuid not null references users(id) on delete cascade,
    company_id uuid not null references users(id) on delete cascade,
    alerts_enabled boolean not null default false,
    created_at timestamptz not null default now(),
    primary key(candidate_id,company_id),
    check(candidate_id<>company_id)
);
create index idx_company_follows_alerts on company_follows(company_id,candidate_id) where alerts_enabled;
create index idx_company_follows_candidate_date on company_follows(candidate_id,created_at desc,company_id);
alter table notifications drop constraint notifications_kind_check;
alter table notifications add constraint notifications_kind_check check (kind in (
    'NEW_APPLICATION','APPLICATION_STATUS','INTERVIEW_PROPOSED','INTERVIEW_RESCHEDULED',
    'INTERVIEW_CONFIRMED','INTERVIEW_DECLINED','INTERVIEW_CANCELLED','INTERVIEW_COMPLETED','INTERVIEW_NO_SHOW','JOB_MATCH','COMPANY_JOB'));
