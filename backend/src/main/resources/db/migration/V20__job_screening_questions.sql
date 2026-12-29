create table job_screening_questions (
    id uuid primary key,
    job_id uuid not null references jobs(id) on delete cascade,
    position integer not null check(position >= 0),
    prompt varchar(500) not null,
    kind varchar(24) not null check(kind in ('YES_NO','SINGLE_CHOICE','SHORT_TEXT')),
    options_text text,
    required boolean not null default true,
    knockout_answer varchar(255),
    created_at timestamptz not null default now()
);
create index idx_job_screening_questions_job on job_screening_questions(job_id, position asc);

create table application_screening_answers (
    id uuid primary key,
    application_id uuid not null references applications(id) on delete cascade,
    question_id uuid not null references job_screening_questions(id) on delete cascade,
    prompt_snapshot varchar(500) not null,
    answer text not null,
    matched_knockout boolean not null default false,
    created_at timestamptz not null default now(),
    unique(application_id, question_id)
);
create index idx_app_screening_answers_app on application_screening_answers(application_id);
