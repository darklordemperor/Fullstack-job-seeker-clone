package com.darklordempeor.jobsdb.infrastructure.persistence.adapter;

import com.darklordempeor.jobsdb.application.model.RecommendationModels.*;
import com.darklordempeor.jobsdb.application.model.HiringModels.Page;
import com.darklordempeor.jobsdb.application.port.RecommendationPort;
import com.darklordempeor.jobsdb.domain.model.RecommendationProfile;
import com.darklordempeor.jobsdb.domain.service.RecommendationRules;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import java.util.Arrays;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import tools.jackson.databind.ObjectMapper;

@Repository
public class JdbcRecommendationAdapter implements RecommendationPort {
    private static final String SCORED="""
        with criteria as (select ?::jsonb skills,?::text location,?::integer salary_min,?::integer salary_max,?::text currency,?::boolean salary_ready),
        scored as (
          select j.*,e.matched_skills,e.location_match,e.salary_match,
            least(cardinality(e.matched_skills),%d)*%d + case when e.location_match then %d else 0 end + case when e.salary_match then %d else 0 end score
          from jobs j join users owner on owner.id=j.employer_id cross join criteria c
          cross join lateral (select
            array(select value from jsonb_array_elements_text(c.skills) value where position(value in lower(j.title||' '||j.description))>0 order by value) matched_skills,
            (c.location<>'' and position(c.location in lower(coalesce(j.location,'')))>0) location_match,
            (c.salary_ready and upper(coalesce(j.salary_currency,''))=c.currency
              and (c.salary_min is null or j.salary_max>=c.salary_min)
              and (c.salary_max is null or j.salary_min<=c.salary_max)) salary_match
          ) e
          where j.status='ACTIVE' and not owner.banned and owner.role='ROLE_EMPLOYER'
            and not exists(select 1 from applications applied where applied.job_id=j.id and applied.job_seeker_id=?)
        )
        """.formatted(RecommendationRules.MAX_SKILLS,RecommendationRules.SKILL_POINTS,RecommendationRules.LOCATION_POINTS,RecommendationRules.SALARY_POINTS);
    private final JdbcTemplate jdbc;
    private final ObjectMapper json;
    public JdbcRecommendationAdapter(JdbcTemplate jdbc,ObjectMapper json) {this.jdbc=jdbc;this.json=json;}
    public Preference preference(UUID user) {
        return jdbc.query("""
            select coalesce(s.recommendations,false) enabled,p.location,p.expected_salary_min,p.expected_salary_max,p.salary_currency,
              array(select sk.name from skills sk where sk.job_seeker_profile_id=p.id order by sk.name limit 100) skills
            from users u left join job_seeker_settings s on s.user_id=u.id left join job_seeker_profiles p on p.user_id=u.id
            where u.id=? and not u.banned and u.role='ROLE_JOB_SEEKER'
            """,(rs,n)->new Preference(rs.getBoolean("enabled"),new RecommendationProfile(Arrays.asList((String[])rs.getArray("skills").getArray()),rs.getString("location"),rs.getObject("expected_salary_min",Integer.class),rs.getObject("expected_salary_max",Integer.class),rs.getString("salary_currency"))),user)
            .stream().findFirst().orElseThrow(()->new ResourceNotFoundException("Account is unavailable"));
    }
    public Page<Match> recommend(UUID user,RecommendationProfile profile,int page,int size) {
        Object[] filters={json.writeValueAsString(profile.skills()),profile.location(),profile.salaryMin(),profile.salaryMax(),profile.currency(),profile.salaryReady(),user};
        long total=jdbc.queryForObject(SCORED+"select count(*) from scored where score>0",Long.class,filters);
        Object[] args=Arrays.copyOf(filters,filters.length+2);args[filters.length]=size;args[filters.length+1]=(long)page*size;
        var matches=jdbc.query(SCORED+"select * from scored where score>0 order by score desc,created_at desc,id limit ? offset ?",
            (rs,n)->new Match(JobSearchSql.row(rs,n),Arrays.asList((String[])rs.getArray("matched_skills").getArray()),rs.getBoolean("location_match"),rs.getBoolean("salary_match")),args);
        return Page.of(matches,total,page,size);
    }
}
