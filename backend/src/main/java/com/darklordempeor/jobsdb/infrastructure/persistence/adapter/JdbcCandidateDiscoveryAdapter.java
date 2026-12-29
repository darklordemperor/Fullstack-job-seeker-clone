package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.application.model.DiscoveredCandidate;
import com.darklordempeor.jobsdb.application.model.HiringModels.Page;
import com.darklordempeor.jobsdb.application.port.CandidateDiscoveryPort;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import com.darklordempeor.jobsdb.domain.model.CandidateCriteria;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Arrays;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class JdbcCandidateDiscoveryAdapter implements CandidateDiscoveryPort {
    private static final String NAME = "coalesce(nullif(btrim(s.display_name),''),nullif(btrim(p.full_name),''),'Candidate')";
    private static final String VISIBLE = "u.role='ROLE_JOB_SEEKER' and not u.banned and s.discoverable";
    private static final String FROM = " from job_seeker_settings s join users u on u.id=s.user_id join job_seeker_profiles p on p.user_id=u.id where " + VISIBLE + " ";
    private static final String SELECT = "select u.id," + NAME + " display_name,p.location,left(coalesce(p.summary,''),2000) summary," +
        "array(select distinct sk.name from skills sk where sk.job_seeker_profile_id=p.id order by sk.name limit 50) skill_names";
    private static final String FILTER = """
        and (?='' or position(lower(?) in lower(%s))>0 or position(lower(?) in lower(coalesce(p.summary,'')))>0
          or exists(select 1 from skills sk where sk.job_seeker_profile_id=p.id and position(lower(?) in lower(sk.name))>0))
        and (?='' or position(lower(?) in lower(coalesce(p.location,'')))>0)
        and (?='' or exists(select 1 from skills sk where sk.job_seeker_profile_id=p.id and position(lower(?) in lower(sk.name))>0))
        """.formatted(NAME);
    private final JdbcTemplate jdbc;
    public JdbcCandidateDiscoveryAdapter(JdbcTemplate jdbc) { this.jdbc = jdbc; }
    public Page<DiscoveredCandidate> search(CandidateCriteria criteria, int page, int size) {
        Object[] filters = {criteria.query(),criteria.query(),criteria.query(),criteria.query(),criteria.location(),criteria.location(),criteria.skill(),criteria.skill()};
        long total = jdbc.queryForObject("select count(*)" + FROM + FILTER, Long.class, filters);
        Object[] args = Arrays.copyOf(filters, filters.length + 2); args[filters.length] = size; args[filters.length + 1] = (long) page * size;
        var rows = jdbc.query(SELECT + FROM + FILTER + " order by lower(" + NAME + "),u.id limit ? offset ?", this::row, args);
        return Page.of(rows, total, page, size);
    }
    public DiscoveredCandidate find(UUID id) {
        return jdbc.query(SELECT + FROM + " and u.id=?", this::row, id).stream().findFirst()
            .orElseThrow(() -> new ResourceNotFoundException("Candidate is unavailable"));
    }
    private DiscoveredCandidate row(ResultSet rs, int index) throws SQLException {
        return new DiscoveredCandidate(rs.getObject("id",UUID.class),rs.getString("display_name"),rs.getString("location"),rs.getString("summary"),
            Arrays.asList((String[]) rs.getArray("skill_names").getArray()));
    }
}
