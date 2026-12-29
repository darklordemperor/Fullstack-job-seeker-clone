-- PostgreSQL 17; additive migration. Existing accounts are not marked verified.
alter table users add column email_verified_at timestamptz;
alter table users add column session_version bigint not null default 0 check (session_version >= 0);

create table account_actions (
    token_hash varchar(64) primary key,
    user_id uuid not null references users(id) on delete cascade,
    purpose varchar(24) not null check (purpose in ('VERIFY_EMAIL', 'RESET_PASSWORD')),
    created_at timestamptz not null default now(),
    expires_at timestamptz not null,
    consumed_at timestamptz,
    check (expires_at > created_at)
);
create unique index account_actions_active_owner on account_actions(user_id, purpose) where consumed_at is null;
create index account_actions_expiry on account_actions(expires_at) where consumed_at is null;

create table email_outbox (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references users(id) on delete cascade,
    purpose varchar(40) not null,
    recipient varchar(320) not null,
    subject varchar(200) not null,
    body text,
    state varchar(16) not null default 'QUEUED' check (state in ('QUEUED', 'SENDING', 'SENT', 'FAILED')),
    attempts integer not null default 0 check (attempts >= 0),
    next_attempt_at timestamptz not null default now(),
    lease_id uuid,
    lease_until timestamptz,
    expires_at timestamptz not null,
    created_at timestamptz not null default now(),
    sent_at timestamptz,
    check (state not in ('SENT', 'FAILED') or body is null)
);
create index email_outbox_ready on email_outbox(next_attempt_at, created_at, id) where state = 'QUEUED';
create index email_outbox_leases on email_outbox(lease_until) where state = 'SENDING';
create index email_outbox_owner on email_outbox(user_id, created_at desc, id);
