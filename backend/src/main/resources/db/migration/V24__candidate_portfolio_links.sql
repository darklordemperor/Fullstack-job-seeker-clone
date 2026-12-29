create table candidate_portfolio_links (
    candidate_id uuid primary key references users(id) on delete cascade,
    portfolio_url varchar(500),
    github_url varchar(500),
    linkedin_url varchar(500),
    updated_at timestamptz not null default now()
);
