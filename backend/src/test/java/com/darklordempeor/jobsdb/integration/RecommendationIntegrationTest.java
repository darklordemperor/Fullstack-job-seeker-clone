package com.darklordempeor.jobsdb.integration;

import org.junit.jupiter.api.*;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.HttpMethod;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.JsonNode;
import java.util.*;
import static org.assertj.core.api.Assertions.*;

@EnabledIfEnvironmentVariable(named="JOBSDB_INTEGRATION_TESTS",matches="true")
@AutoConfigureMockMvc
@SpringBootTest(properties={"spring.datasource.url=${TEST_DATABASE_URL:jdbc:postgresql://127.0.0.1:55439/jobsdb_test}","spring.datasource.username=${TEST_DATABASE_USER:jobsdb}","spring.datasource.password=${TEST_DATABASE_PASSWORD:}","account.mail-enabled=false"})
class RecommendationIntegrationTest {
    // Separate fixture currency from browser jobs so both suites can share jobsdb_test sequentially.
    private static final String CURRENCY="QZZ";
    @Autowired MockMvc mvc; @Autowired ObjectMapper json; @Autowired JdbcTemplate jdbc;
    record Reply(int status,JsonNode body,String cache){JsonNode data(){return body.path("data");}}
    record Account(String token,String id,String email){}
    @BeforeEach void closeOnlyThisSuiteHistoricalJobFixtures(){
        assertTestDatabase();
        jdbc.update("update jobs set status='CLOSED' where employer_id in(select id from users where email like 'rec-it-%@example.com')");
    }
    private void assertTestDatabase(){assertThat(jdbc.queryForObject("select current_database()",String.class)).isEqualTo("jobsdb_test");}
    private Reply request(String method,String path,Object body,String token)throws Exception{
        assertTestDatabase();String[] target=path.split("\\?",2);
        var builder=org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request(HttpMethod.valueOf(method),target[0]).contentType("application/json");
        if(target.length==2)for(String pair:target[1].split("&")){var parts=pair.split("=",2);builder.queryParam(parts[0],parts.length==1?"":parts[1]);}
        if(body!=null)builder.content(json.writeValueAsString(body));if(token!=null)builder.header("Authorization","Bearer "+token);
        var response=mvc.perform(builder).andReturn().getResponse();return new Reply(response.getStatus(),json.readTree(response.getContentAsString()),response.getHeader("Cache-Control"));
    }
    private Account account(String role)throws Exception{
        String email="rec-it-"+UUID.randomUUID()+"@example.com";
        var reply=request("POST","/api/auth/register/"+role,Map.of("email",email,"password","TestPassword123!","displayName","Recommendation Test"),null);assertThat(reply.status()).isEqualTo(200);
        return new Account(reply.data().path("accessToken").asText(),jdbc.queryForObject("select id::text from users where email=?",String.class,email),email);
    }
    private void enabled(Account candidate,boolean enabled)throws Exception{
        assertThat(request("PUT","/api/job-seeker/settings",Map.of("displayName","Candidate","contactEmail",candidate.email(),"discoverable",false,"recommendations",enabled),candidate.token()).status()).isEqualTo(200);
    }
    private void profile(Account candidate,List<String> skills,String location,Integer min,Integer max,String currency)throws Exception{
        var body=new HashMap<String,Object>();body.put("fullName","Private Candidate");body.put("phone","0812345678");body.put("location",location);body.put("expectedSalaryMin",min);body.put("expectedSalaryMax",max);body.put("salaryCurrency",currency);body.put("skills",skills.stream().map(s->Map.of("name",s)).toList());
        assertThat(request("PUT","/api/job-seeker/profile",body,candidate.token()).status()).isEqualTo(200);
    }
    private String job(Account employer,String title,String location,Integer min,Integer max,String currency,boolean active)throws Exception{
        var body=new HashMap<String,Object>();body.put("title",title);body.put("description","Evidence-based matching");body.put("location",location);body.put("salaryMin",min);body.put("salaryMax",max);body.put("salaryCurrency",currency);
        var reply=request("POST","/api/jobs",body,employer.token());assertThat(reply.status()).isEqualTo(200);String id=reply.data().path("id").asText();if(active)status(employer,id,"ACTIVE");return id;
    }
    private void status(Account employer,String id,String status)throws Exception{assertThat(request("PATCH","/api/jobs/"+id+"/status",Map.of("status",status),employer.token()).status()).isEqualTo(200);}
    private Reply recommended(Account candidate)throws Exception{return request("GET","/api/job-seeker/recommendations?size=20",null,candidate.token());}
    private List<String> ids(JsonNode result){var ids=new ArrayList<String>();result.path("jobs").path("content").forEach(row->ids.add(row.path("job").path("id").asText()));return ids;}
    @Test void distinguishesOptOutColdStartAndOwnProfileWithoutDiscoveryConsent()throws Exception{
        var candidate=account("job-seeker");var employer=account("employer");String key="Reco"+UUID.randomUUID().toString().replace("-","")+"%_";
        var off=recommended(candidate);assertThat(off.status()).isEqualTo(200);assertThat(off.cache()).contains("no-store");assertThat(off.data().path("enabled").asBoolean()).isFalse();assertThat(ids(off.data())).isEmpty();
        enabled(candidate,true);assertThat(recommended(candidate).data().path("hasCriteria").asBoolean()).isFalse();
        profile(candidate,List.of(key),"",null,null,"");String matching=job(employer,key,"Elsewhere",null,null,null,true);
        job(employer,key.replace("%_",""),"Elsewhere",null,null,null,true);
        var result=recommended(candidate).data();assertThat(result.path("enabled").asBoolean()).isTrue();assertThat(result.path("hasCriteria").asBoolean()).isTrue();assertThat(ids(result)).containsExactly(matching);
        var another=account("job-seeker");enabled(another,true);assertThat(ids(recommended(another).data())).isEmpty();
        enabled(candidate,false);assertThat(ids(recommended(candidate).data())).isEmpty();
    }
    @Test void returnsExplainableScoresWithStablePaginationAndNoZeroScoreFallback()throws Exception{
        var candidate=account("job-seeker");var employer=account("employer");String key="R"+UUID.randomUUID().toString().substring(0,8),location="Location"+key;
        var skills=java.util.stream.IntStream.range(0,6).mapToObj(i->key+"Skill"+i).toList();profile(candidate,skills,location,1000,2000,CURRENCY);enabled(candidate,true);
        String full=job(employer,String.join(" ",skills),location,2000,3000,CURRENCY,true);
        String one=job(employer,skills.getFirst(),location,1000,2000,CURRENCY,true);
        String loc=job(employer,"Location only",location,null,null,null,true);
        job(employer,"No matching evidence","Elsewhere",1000,2000,"USD",true);
        var reply=recommended(candidate);assertThat(ids(reply.data())).containsExactly(full,one,loc);
        var rows=reply.data().path("jobs").path("content");assertThat(rows.get(0).path("score").asInt()).isEqualTo(100);assertThat(rows.get(0).path("matchedSkills").size()).isEqualTo(6);assertThat(rows.get(0).path("salaryMatch").asBoolean()).isTrue();
        assertThat(rows.get(1).path("score").asInt()).isEqualTo(60);assertThat(rows.get(2).path("score").asInt()).isEqualTo(25);
        var paged=request("GET","/api/job-seeker/recommendations?size=1&page=1",null,candidate.token()).data();assertThat(ids(paged)).containsExactly(one);assertThat(paged.path("jobs").path("totalElements").asInt()).isEqualTo(3);
        assertThat(reply.data().toString()).doesNotContain(candidate.email(),"0812345678","Private Candidate");
    }
    @Test void excludesClosedDraftAppliedAndBannedEmployersAndRecomputesCurrentProfile()throws Exception{
        var candidate=account("job-seeker");var employer=account("employer");var banned=account("employer");String key="Reco"+UUID.randomUUID();profile(candidate,List.of(key),"",null,null,"");enabled(candidate,true);
        String active=job(employer,key+" active","",null,null,null,true);String closed=job(employer,key+" closed","",null,null,null,true);status(employer,closed,"CLOSED");job(employer,key+" draft","",null,null,null,false);
        job(banned,key+" banned","",null,null,null,true);jdbc.update("update users set banned=true where id=?",UUID.fromString(banned.id()));assertThat(ids(recommended(candidate).data())).containsExactly(active);
        assertThat(request("POST","/api/applications",Map.of("jobId",active),candidate.token()).status()).isEqualTo(200);assertThat(ids(recommended(candidate).data())).isEmpty();
        profile(candidate,List.of("Changed"+UUID.randomUUID()),"",null,null,"");assertThat(ids(recommended(candidate).data())).isEmpty();
    }
    @Test void salaryNeedsComparableBoundsAndApiEnforcesRolesAndSafeOpenApi()throws Exception{
        var candidate=account("job-seeker");var employer=account("employer");profile(candidate,List.of(),"",1000,2000,CURRENCY);enabled(candidate,true);
        String overlap=job(employer,"Salary overlap","",2000,3000,CURRENCY,true);job(employer,"Missing bounds","",null,null,CURRENCY,true);job(employer,"Wrong currency","",1000,2000,"USD",true);String above=job(employer,"Outside range","",3000,4000,CURRENCY,true);
        assertThat(ids(recommended(candidate).data())).containsExactly(overlap);
        profile(candidate,List.of(),"",1000,null,CURRENCY);assertThat(ids(recommended(candidate).data())).containsExactlyInAnyOrder(overlap,above);
        String minOnly=job(employer,"Advertised minimum only","",1500,null,CURRENCY,true);
        profile(candidate,List.of(),"",null,2000,CURRENCY);assertThat(ids(recommended(candidate).data())).containsExactlyInAnyOrder(overlap,minOnly);
        String path="/api/job-seeker/recommendations";assertThat(request("GET",path,null,null).status()).isIn(401,403);assertThat(request("GET",path,null,employer.token()).status()).isEqualTo(403);assertThat(request("GET",path+"?page=nope",null,candidate.token()).status()).isEqualTo(400);assertThat(request("GET",path+"?size=0&page=-2",null,candidate.token()).status()).isEqualTo(200);
        var spec=request("GET","/api-docs",null,null).body();assertThat(spec.path("paths").path(path).path("get").path("description").asText()).contains("not a probability","already-applied");
        jdbc.update("update users set banned=true where id=?",UUID.fromString(candidate.id()));assertThat(request("GET",path,null,candidate.token()).status()).isIn(401,403);
    }
}
