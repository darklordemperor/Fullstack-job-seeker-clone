-- Application row locks serialize message sequence allocation, retries and read watermarks.
create table application_messages (
    id uuid primary key,
    application_id uuid not null references applications(id) on delete cascade,
    sequence bigint not null check(sequence>0),
    sender_id uuid not null references users(id) on delete cascade,
    sender_role varchar(16) not null check(sender_role in ('CANDIDATE','EMPLOYER')),
    client_message_id uuid not null,
    body text not null check(char_length(body) between 1 and 2000),
    created_at timestamptz not null default now(),
    unique(application_id,sequence),
    unique(application_id,sender_id,client_message_id)
);
create index idx_application_messages_date on application_messages(application_id,created_at desc);
create table application_message_reads (
    application_id uuid not null references applications(id) on delete cascade,
    user_id uuid not null references users(id) on delete cascade,
    through_sequence bigint not null default 0 check(through_sequence>=0),
    primary key(application_id,user_id)
);
alter table notifications drop constraint notifications_kind_check;
alter table notifications add constraint notifications_kind_check check(kind in (
    'NEW_APPLICATION','APPLICATION_STATUS','INTERVIEW_PROPOSED','INTERVIEW_RESCHEDULED',
    'INTERVIEW_CONFIRMED','INTERVIEW_DECLINED','INTERVIEW_CANCELLED','INTERVIEW_COMPLETED','INTERVIEW_NO_SHOW',
    'JOB_MATCH','COMPANY_JOB','APPLICATION_MESSAGE'));
