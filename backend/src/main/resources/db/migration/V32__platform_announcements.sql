create table platform_announcements (
    id uuid primary key default gen_random_uuid(),
    title varchar(120) not null,
    message varchar(500) not null,
    severity varchar(20) not null default 'INFO' check (severity in ('INFO', 'WARNING', 'MAINTENANCE')),
    active boolean not null default true,
    created_by uuid references users(id) on delete set null,
    created_at timestamptz not null default now()
);

create index idx_platform_announcements_active
    on platform_announcements(created_at desc)
    where active = true;
