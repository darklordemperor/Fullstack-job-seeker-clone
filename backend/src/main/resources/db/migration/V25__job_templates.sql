create table job_templates (
    id uuid primary key,
    employer_id uuid not null references users(id) on delete cascade,
    name varchar(120) not null check(char_length(trim(name)) between 1 and 120),
    title varchar(255) not null,
    description text not null,
    location varchar(255),
    salary_min numeric(12, 2),
    salary_max numeric(12, 2),
    salary_currency varchar(3) default 'THB',
    employment_type varchar(40),
    work_mode varchar(40),
    created_at timestamptz not null default now()
);
create index idx_job_templates_employer on job_templates(employer_id, created_at desc);
