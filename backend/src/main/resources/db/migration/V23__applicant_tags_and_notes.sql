create table applicant_tags (
    application_id uuid not null references applications(id) on delete cascade,
    employer_id uuid not null references users(id) on delete cascade,
    tag varchar(40) not null check(char_length(trim(tag)) between 1 and 40),
    created_at timestamptz not null default now(),
    primary key(application_id, tag)
);
create index idx_applicant_tags_employer on applicant_tags(employer_id, tag);

create table candidate_application_notes (
    application_id uuid primary key references applications(id) on delete cascade,
    candidate_id uuid not null references users(id) on delete cascade,
    note text not null check(char_length(note) <= 2000),
    updated_at timestamptz not null default now()
);
