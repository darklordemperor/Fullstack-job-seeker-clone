create table employer_team_members (
    id uuid primary key,
    owner_employer_id uuid not null references users(id) on delete cascade,
    member_user_id uuid references users(id) on delete set null,
    invited_email varchar(255) not null,
    role varchar(24) not null check(role in ('OWNER','RECRUITER','INTERVIEWER')),
    status varchar(16) not null check(status in ('INVITED','ACTIVE','REVOKED')),
    invited_at timestamptz not null default now(),
    accepted_at timestamptz,
    unique(owner_employer_id, invited_email)
);
create index idx_employer_team_owner on employer_team_members(owner_employer_id, status);
create index idx_employer_team_member_user on employer_team_members(member_user_id) where member_user_id is not null;
