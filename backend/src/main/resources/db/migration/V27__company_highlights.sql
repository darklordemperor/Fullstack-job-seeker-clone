create table company_highlights (
    employer_id uuid primary key references users(id) on delete cascade,
    industry varchar(120),
    company_size varchar(60),
    founded_year smallint check(founded_year is null or founded_year between 1800 and 2100),
    benefits text not null default '',
    updated_at timestamptz not null default now()
);
