-- Unspecified legacy job attributes stay null; no inferred employment arrangements.
alter table jobs add column employment_type varchar(20)
    check (employment_type in ('FULL_TIME','PART_TIME','CONTRACT','INTERNSHIP','TEMPORARY'));
alter table jobs add column work_mode varchar(12) check (work_mode in ('ON_SITE','HYBRID','REMOTE'));
create index idx_jobs_active_arrangement on jobs(employment_type,work_mode,created_at desc,id) where status='ACTIVE';
create index idx_jobs_active_salary on jobs(salary_currency,salary_min,created_at desc,id) where status='ACTIVE';

alter table saved_searches add column employment_type varchar(20)
    check (employment_type in ('FULL_TIME','PART_TIME','CONTRACT','INTERNSHIP','TEMPORARY'));
alter table saved_searches add column work_mode varchar(12) check (work_mode in ('ON_SITE','HYBRID','REMOTE'));
alter table saved_searches add column sort varchar(12) not null default 'NEWEST'
    check (sort in ('NEWEST','OLDEST','SALARY_HIGH','SALARY_LOW'));
alter table saved_searches add constraint saved_searches_salary_sort_currency
    check (sort not in ('SALARY_HIGH','SALARY_LOW') or currency ~ '^[A-Z]{3}$');
alter table saved_searches drop constraint saved_searches_check2;
alter table saved_searches add constraint saved_searches_nonempty_criteria
    check (query<>'' or location<>'' or salary_min is not null or salary_max is not null or currency<>'' or employment_type is not null or work_mode is not null);
drop index idx_saved_searches_criteria;
create unique index idx_saved_searches_criteria on saved_searches
    (user_id,lower(query),lower(location),coalesce(salary_min,-1),coalesce(salary_max,-1),currency,coalesce(employment_type,''),coalesce(work_mode,''));
