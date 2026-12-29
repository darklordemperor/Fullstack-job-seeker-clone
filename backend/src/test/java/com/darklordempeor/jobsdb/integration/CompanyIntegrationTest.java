package com.darklordempeor.jobsdb.integration;

import org.junit.jupiter.api.Test;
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
class CompanyIntegrationTest {
    @Autowired MockMvc mvc; @Autowired ObjectMapper json; @Autowired JdbcTemplate jdbc;
    @Autowired org.springframework.transaction.PlatformTransactionManager transactions;
    @Autowired com.darklordempeor.jobsdb.application.usecase.employer.EmployerUseCase employers;
    record Reply(int status,JsonNode body){JsonNode data(){return body.path("data");}}
    record Account(String token,String id){}
    private Reply request(String method,String path,Object body,String token)throws Exception{
        assertThat(jdbc.queryForObject("select current_database()",String.class)).isEqualTo("jobsdb_test");
        var builder=org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request(HttpMethod.valueOf(method),path).contentType("application/json");
        if(body!=null)builder.content(json.writeValueAsString(body)); if(token!=null)builder.header("Authorization","Bearer "+token);
        var response=mvc.perform(builder).andReturn().getResponse(); return new Reply(response.getStatus(),json.readTree(response.getContentAsString()));
    }
    private Account account(String role)throws Exception{
        String email="company-"+UUID.randomUUID()+"@example.com";
        var reply=request("POST","/api/auth/register/"+role,Map.of("email",email,"password","TestPassword123!","displayName","Company Test"),null);
        assertThat(reply.status()).isEqualTo(200);
        return new Account(reply.data().path("accessToken").asText(),jdbc.queryForObject("select id::text from users where email=?",String.class,email));
    }
    private String job(Account employer,String title,boolean active)throws Exception{
        var reply=request("POST","/api/jobs",Map.of("title",title,"description","Company publication test","location","Bangkok"),employer.token());
        assertThat(reply.status()).isEqualTo(200); String id=reply.data().path("id").asText(); if(active)status(employer,id,"ACTIVE"); return id;
    }
    private void status(Account employer,String id,String status)throws Exception{assertThat(request("PATCH","/api/jobs/"+id+"/status",Map.of("status",status),employer.token()).status()).isEqualTo(200);}
    private String follow(Account employer){return "/api/job-seeker/companies/"+employer.id()+"/follow";}
    private JsonNode inbox(Account candidate)throws Exception{return request("GET","/api/notifications",null,candidate.token()).data();}

    @Test void publicProfilesHideDraftAccountsPrivateFieldsAndUnsafeLegacyLinks()throws Exception{
        var employer=account("employer"); String path="/api/companies/"+employer.id();
        String first=job(employer,"Published job",false);
        assertThat(request("GET",path,null,null).status()).isEqualTo(404);
        status(employer,first,"ACTIVE"); job(employer,"Private draft",false);
        jdbc.update("update employer_profiles set website='javascript:alert(1)',description='Public description' where user_id=?",UUID.fromString(employer.id()));
        var profile=request("GET",path,null,null); assertThat(profile.status()).isEqualTo(200);
        assertThat(profile.data().propertyNames()).containsExactlyInAnyOrder("id","companyName","website","description","location","activeJobs");
        assertThat(profile.data().path("website").asText()).isEmpty(); assertThat(profile.data().path("activeJobs").asInt()).isEqualTo(1);
        var jobs=request("GET",path+"/jobs",null,null).data(); assertThat(jobs.path("totalElements").asInt()).isEqualTo(1); assertThat(jobs.path("content").get(0).path("id").asText()).isEqualTo(first);
        jdbc.update("update users set banned=true where id=?",UUID.fromString(employer.id()));
        assertThat(request("GET",path,null,null).status()).isEqualTo(404); assertThat(request("GET",path+"/jobs",null,null).status()).isEqualTo(404);
    }
    @Test void followIsPrivateExplicitOwnedAndUnavailableCompaniesRemainRemovable()throws Exception{
        var employer=account("employer");job(employer,"Visible company",true); var a=account("job-seeker");var b=account("job-seeker");String path=follow(employer);
        assertThat(request("PUT",path,Map.of("alertsEnabled",true),null).status()).isIn(401,403);
        assertThat(request("PUT",path,Map.of("alertsEnabled",true),employer.token()).status()).isEqualTo(403);
        assertThat(request("PUT",path,Map.of(),a.token()).status()).isEqualTo(400);
        assertThat(request("PUT",path,Map.of("alertsEnabled",false),a.token()).data().path("following").asBoolean()).isTrue();
        assertThat(request("GET",path,null,b.token()).data().path("following").asBoolean()).isFalse();
        assertThat(request("GET","/api/job-seeker/following",null,b.token()).data().path("totalElements").asInt()).isZero();
        jdbc.update("update users set banned=true where id=?",UUID.fromString(employer.id()));
        var unavailable=request("GET","/api/job-seeker/following",null,a.token()).data().path("content").get(0);
        assertThat(unavailable.path("available").asBoolean()).isFalse();assertThat(unavailable.path("companyName").asText()).isEmpty();
        assertThat(request("DELETE",path,null,a.token()).status()).isEqualTo(200);assertThat(request("DELETE",path,null,a.token()).status()).isEqualTo(200);
        assertThat(request("GET","/api/job-seeker/following",null,a.token()).data().path("totalElements").asInt()).isZero();
    }
    @Test void explicitFutureAlertsDeduplicateWithSavedSearchesAndNeverBackfill()throws Exception{
        var employer=account("employer");String key="company-alert-"+UUID.randomUUID();String old=job(employer,key+" old",true);
        var candidate=account("job-seeker");String path=follow(employer);
        request("PUT",path,Map.of("alertsEnabled",false),candidate.token());job(employer,key+" silent",true);assertThat(inbox(candidate).path("totalElements").asInt()).isZero();
        request("PUT",path,Map.of("alertsEnabled",true),candidate.token());assertThat(inbox(candidate).path("totalElements").asInt()).isZero();
        String fresh=job(employer,key+" new",true);var first=inbox(candidate);assertThat(first.path("totalElements").asInt()).isEqualTo(1);
        assertThat(first.path("content").get(0).path("kind").asText()).isEqualTo("COMPANY_JOB");assertThat(first.path("content").get(0).path("href").asText()).isEqualTo("/jobs/"+fresh);
        status(employer,old,"CLOSED");status(employer,old,"ACTIVE");assertThat(inbox(candidate).path("totalElements").asInt()).isEqualTo(1);
        assertThat(request("POST","/api/job-seeker/saved-searches",Map.of("name","Company matches","query",key,"inAppEnabled",true),candidate.token()).status()).isEqualTo(200);
        job(employer,key+" both mechanisms",true);assertThat(inbox(candidate).path("totalElements").asInt()).isEqualTo(2);
        request("DELETE",path,null,candidate.token());job(employer,"Unrelated future role",true);assertThat(inbox(candidate).path("totalElements").asInt()).isEqualTo(2);
    }
    @Test void publicationAndFollowerDeliveryRollbackTogetherAndConcurrentRetriesDeliverOnce()throws Exception{
        var employer=account("employer");job(employer,"Visible company",true);var candidate=account("job-seeker");
        request("PUT",follow(employer),Map.of("alertsEnabled",true),candidate.token());String draft=job(employer,"Atomic publication",false);
        var employerId=UUID.fromString(employer.id());var jobId=UUID.fromString(draft);
        assertThatThrownBy(()->new org.springframework.transaction.support.TransactionTemplate(transactions).executeWithoutResult(tx->{
            employers.updateStatus(employerId,jobId,com.darklordempeor.jobsdb.domain.model.JobStatus.ACTIVE);
            throw new IllegalStateException("Force rollback after follower insertion");
        })).isInstanceOf(IllegalStateException.class);
        assertThat(jdbc.queryForObject("select status from jobs where id=?",String.class,jobId)).isEqualTo("DRAFT");
        assertThat(jdbc.queryForObject("select count(*) from job_publications where job_id=?",Integer.class,jobId)).isZero();
        assertThat(inbox(candidate).path("totalElements").asInt()).isZero();
        try(var pool=java.util.concurrent.Executors.newFixedThreadPool(2)){
            var start=new java.util.concurrent.CountDownLatch(1);
            var a=pool.submit(()->{start.await();return employers.updateStatus(employerId,jobId,com.darklordempeor.jobsdb.domain.model.JobStatus.ACTIVE);});
            var b=pool.submit(()->{start.await();return employers.updateStatus(employerId,jobId,com.darklordempeor.jobsdb.domain.model.JobStatus.ACTIVE);});
            start.countDown();a.get(20,java.util.concurrent.TimeUnit.SECONDS);b.get(20,java.util.concurrent.TimeUnit.SECONDS);
        }
        assertThat(inbox(candidate).path("totalElements").asInt()).isEqualTo(1);
    }
}
