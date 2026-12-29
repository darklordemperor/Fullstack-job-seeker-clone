create table company_reviews (
    id uuid primary key default gen_random_uuid(),
    employer_id uuid not null references users(id) on delete cascade,
    reviewer_id uuid not null references users(id) on delete cascade,
    rating integer not null check (rating between 1 and 5),
    title varchar(140) not null,
    pros varchar(1000),
    cons varchar(1000),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    unique (employer_id, reviewer_id)
);

create index idx_company_reviews_employer_created
    on company_reviews(employer_id, created_at desc);
