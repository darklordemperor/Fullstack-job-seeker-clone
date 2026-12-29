create table notification_preferences (
    user_id uuid primary key references users(id) on delete cascade,
    application_status boolean not null default true,
    interview boolean not null default true,
    offer boolean not null default true,
    message boolean not null default true,
    job_match boolean not null default true,
    updated_at timestamptz not null default now()
);
