-- Preserve existing explicitly enabled in-app searches; never opt existing users into email.
alter table saved_searches add column in_app_enabled boolean not null default true;
alter table saved_searches add column email_enabled boolean not null default false;
alter table saved_searches add column email_frequency varchar(12) not null default 'IMMEDIATE'
    check (email_frequency in ('IMMEDIATE','DAILY','WEEKLY'));
alter table saved_searches add column version integer not null default 1 check (version>0);
alter table saved_searches add constraint saved_searches_id_owner unique(id,user_id);

create table saved_search_email_matches (
    search_id uuid not null,
    recipient_id uuid not null references users(id) on delete cascade,
    job_id uuid not null references jobs(id) on delete cascade,
    search_version integer not null,
    due_at timestamptz not null,
    expires_at timestamptz not null,
    state varchar(12) not null default 'PENDING' check (state in ('PENDING','QUEUED','CANCELLED')),
    created_at timestamptz not null default now(),
    primary key(search_id,job_id),
    foreign key(search_id,recipient_id) references saved_searches(id,user_id) on delete cascade
);
create index idx_saved_search_email_due on saved_search_email_matches(due_at,recipient_id,job_id) where state='PENDING';
create index idx_saved_search_email_recipient_job on saved_search_email_matches(recipient_id,job_id);

-- One queued email claim per candidate/job, even when several searches/frequencies match.
create table job_alert_email_claims (
    recipient_id uuid not null references users(id) on delete cascade,
    job_id uuid not null references jobs(id) on delete cascade,
    outbox_id uuid not null references email_outbox(id) on delete cascade,
    created_at timestamptz not null default now(),
    primary key(recipient_id,job_id)
);
create index idx_job_alert_email_outbox on job_alert_email_claims(outbox_id);
