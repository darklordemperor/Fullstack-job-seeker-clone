package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.domain.model.Job;
import com.darklordempeor.jobsdb.domain.model.JobStatus;
import com.darklordempeor.jobsdb.domain.repository.JobRepository;
import com.darklordempeor.jobsdb.infrastructure.persistence.entity.JobEntity;
import com.darklordempeor.jobsdb.infrastructure.persistence.repository.JpaJobRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Repository;

@Repository
public class JobRepositoryAdapter implements JobRepository {
	private final JpaJobRepository jobs;
    private final org.springframework.jdbc.core.JdbcTemplate jdbc;

	public JobRepositoryAdapter(JpaJobRepository jobs,org.springframework.jdbc.core.JdbcTemplate jdbc) {
		this.jobs = jobs;
        this.jdbc = jdbc;
	}

	@Override
	public Job save(Job job) {
		return toDomain(jobs.save(toEntity(job)));
	}

	@Override
	public Optional<Job> findById(UUID id) {
		return jobs.findById(id).map(this::toDomain);
	}

	@Override
	public List<Job> findAllPublic(int page, int size, String query, String location) {
		return search(new com.darklordempeor.jobsdb.domain.model.JobCriteria(query,location,null,null,"",null,null,null),page,size);
	}

	@Override
	public long countPublic(String query, String location) {
		return countMatching(new com.darklordempeor.jobsdb.domain.model.JobCriteria(query,location,null,null,"",null,null,null));
	}
    public List<Job> search(com.darklordempeor.jobsdb.domain.model.JobCriteria criteria,int page,int size) {
        var args=new java.util.ArrayList<Object>(java.util.Arrays.asList(JobSearchSql.values(criteria)));
        args.add(criteria.postedWithinDays()); args.add(criteria.postedWithinDays());
        args.add(size); args.add((long)page*size);
        return jdbc.query("select j.* from jobs j "+JobSearchSql.CRITERIA+" where j.status='ACTIVE' and "+JobSearchSql.MATCH+
            " and (?::integer is null or j.created_at >= now() - make_interval(days => ?::integer))"+
            " order by "+JobSearchSql.order(criteria.sort())+" limit ? offset ?",JobSearchSql::row,args.toArray());
    }
    public long countMatching(com.darklordempeor.jobsdb.domain.model.JobCriteria criteria) {
        var args=new java.util.ArrayList<Object>(java.util.Arrays.asList(JobSearchSql.values(criteria)));
        args.add(criteria.postedWithinDays()); args.add(criteria.postedWithinDays());
        return jdbc.queryForObject("select count(*) from jobs j "+JobSearchSql.CRITERIA+" where j.status='ACTIVE' and "+JobSearchSql.MATCH+
            " and (?::integer is null or j.created_at >= now() - make_interval(days => ?::integer))",Long.class,args.toArray());
    }

	@Override
	public List<Job> findByEmployerId(UUID employerId) {
		return jobs.findByEmployerId(employerId).stream().map(this::toDomain).toList();
	}

	@Override
	public long count() {
		return jobs.count();
	}

	@Override
	public long countActive() {
		return jobs.countByStatus(JobStatus.ACTIVE);
	}

	@Override
	public long countCreatedSince(Instant since) {
		return jobs.countByCreatedAtAfter(since);
	}

	private Job toDomain(JobEntity entity) {
		return new Job(entity.getId(), entity.getEmployerId(), entity.getTitle(), entity.getDescription(), entity.getLocation(),
				entity.getSalaryMin(), entity.getSalaryMax(), entity.getSalaryCurrency(), entity.getStatus(), entity.getCreatedAt(),entity.getEmploymentType(),entity.getWorkMode());
	}

	private JobEntity toEntity(Job job) {
		JobEntity entity = new JobEntity();
		entity.setId(job.id());
		entity.setEmployerId(job.employerId());
		entity.setTitle(job.title());
		entity.setDescription(job.description());
		entity.setLocation(job.location());
		entity.setSalaryMin(job.salaryMin());
		entity.setSalaryMax(job.salaryMax());
		entity.setSalaryCurrency(job.salaryCurrency());
        entity.setEmploymentType(job.employmentType()); entity.setWorkMode(job.workMode());
		entity.setStatus(job.status());
		entity.setCreatedAt(job.createdAt());
		return entity;
	}
}
