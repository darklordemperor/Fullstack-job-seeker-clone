-- Keep submitted snapshots, events, résumé references and interview revisions.
alter table applications drop constraint applications_status_check;
alter table applications add constraint applications_status_check
    check (status in ('SUBMITTED','REVIEWING','REJECTED','HIRED','WITHDRAWN'));
alter table application_events drop constraint application_events_to_status_check;
alter table application_events add constraint application_events_to_status_check
    check (to_status in ('SUBMITTED','REVIEWING','REJECTED','HIRED','WITHDRAWN'));
