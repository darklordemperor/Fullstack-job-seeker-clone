package com.darklordempeor.jobsdb.integration;

import com.darklordempeor.jobsdb.application.port.JobAlertEmailPort;
import com.darklordempeor.jobsdb.application.port.MailOutboxPort;
import com.darklordempeor.jobsdb.application.model.AccountModels.Mail;
import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.http.HttpMethod;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.JsonNode;
import static org.assertj.core.api.Assertions.*;

@EnabledIfEnvironmentVariable(named="JOBSDB_INTEGRATION_TESTS",matches="true")
@AutoConfigureMockMvc
@SpringBootTest(properties={"spring.datasource.url=${TEST_DATABASE_URL:jdbc:postgresql://127.0.0.1:55439/jobsdb_test}","spring.datasource.username=${TEST_DATABASE_USER:jobsdb}","spring.datasource.password=${TEST_DATABASE_PASSWORD:}","account.mail-enabled=false"})
class SavedSearchPreferencesIntegrationTest {
    @Autowired MockMvc mvc;@Autowired JdbcTemplate jdbc;@Autowired ObjectMapper json;
    @Autowired JobAlertEmailPort queue;@Autowired MailOutboxPort outbox;
    record Account(UUID id,String email,String access){}
    record Reply(int status,JsonNode body){JsonNode data(){return body.path("data");}}
    private static final String SEARCHES="/api/job-seeker/saved-searches";
    private Reply request(String method,String path,Object body,String access)throws Exception{
        assertThat(jdbc.queryForObject("select current_database()",String.class)).isEqualTo("jobsdb_test");
        var builder=org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request(HttpMethod.valueOf(method),path).contentType("application/json");
        if(access!=null)builder.header("Authorization","Bearer "+access);if(body!=null)builder.content(json.writeValueAsString(body));
        var response=mvc.perform(builder).andReturn().getResponse();return new Reply(response.getStatus(),json.readTree(response.getContentAsString()));
    }
    private Account account(String role,boolean verified)throws Exception{
        String email="preferences-"+UUID.randomUUID()+"@example.com";
        var reply=request("POST","/api/auth/register/"+role,Map.of("email",email,"password","TestPassword123!","displayName","Preference Test"),null);assertThat(reply.status()).isEqualTo(200);
        var result=new Account(jdbc.queryForObject("select id from users where email=?",UUID.class,email),email,reply.data().path("accessToken").asText());
        if(verified){String body=jdbc.queryForObject("select body from email_outbox where user_id=? and purpose='VERIFY_EMAIL' order by created_at desc limit 1",String.class,result.id());
            var matcher=java.util.regex.Pattern.compile("#token=([A-Za-z0-9_-]{43})").matcher(body);assertThat(matcher.find()).isTrue();
            assertThat(request("POST","/api/auth/verify-email",Map.of("token",matcher.group(1)),null).status()).isEqualTo(200);}
        return result;
    }
    private Map<String,Object> criteria(String keyword,boolean inApp,boolean email,String frequency){
        var input=new HashMap<String,Object>();input.put("name",keyword);input.put("query",keyword);input.put("inAppEnabled",inApp);input.put("emailEnabled",email);input.put("emailFrequency",frequency);return input;
    }
    private JsonNode save(Account user,Map<String,Object> criteria)throws Exception{
        var reply=request("POST",SEARCHES,criteria,user.access());assertThat(reply.status()).isEqualTo(200);return reply.data();
    }
    private String job(Account employer,String title)throws Exception{
        var reply=request("POST","/api/jobs",Map.of("title",title,"description","Email matching evidence","location","Bangkok","salaryCurrency","THB"),employer.access());assertThat(reply.status()).isEqualTo(200);
        String id=reply.data().path("id").asText();assertThat(request("PATCH","/api/jobs/"+id+"/status",Map.of("status","ACTIVE"),employer.access()).status()).isEqualTo(200);return id;
    }
    private Mail claim(Account user){
        queue.queueDue(20);jdbc.update("update email_outbox set next_attempt_at='1800-01-01' where user_id=? and purpose='JOB_ALERT' and state='QUEUED'",user.id());
        var result=outbox.claim(1);assertThat(result).hasSize(1);assertThat(result.getFirst().recipient()).isEqualTo(user.email());assertThat(result.getFirst().purpose()).isEqualTo("JOB_ALERT");return result.getFirst();
    }
    private long count(Account user,String table){return jdbc.queryForObject("select count(*) from "+table+" where recipient_id=?",Long.class,user.id());}

    @Test void editingIsOwnerScopedVersionedAndPreservesPausedState()throws Exception{
        var user=account("job-seeker",false);var stranger=account("job-seeker",false);var employer=account("employer",false);
        String key="edit-"+UUID.randomUUID();var input=criteria(key,false,false,"DAILY");String id=save(user,input).path("id").asText();
        var update=Map.of("search",input,"expectedVersion",1);
        assertThat(request("PUT",SEARCHES+"/"+id,update,null).status()).isEqualTo(401);
        assertThat(request("PUT",SEARCHES+"/"+id,update,employer.access()).status()).isEqualTo(403);
        assertThat(request("PUT",SEARCHES+"/"+id,update,stranger.access()).status()).isEqualTo(404);
        assertThat(request("PUT",SEARCHES+"/"+id,Map.of("search",input),user.access()).status()).isEqualTo(400);
        var paused=request("PATCH",SEARCHES+"/"+id,Map.of("enabled",false),user.access()).data();assertThat(paused.path("version").asInt()).isEqualTo(2);
        assertThat(request("PUT",SEARCHES+"/"+id,update,user.access()).status()).isEqualTo(409);
        input.put("name","Edited name");input.put("workMode","REMOTE");
        var edited=request("PUT",SEARCHES+"/"+id,Map.of("search",input,"expectedVersion",2),user.access());assertThat(edited.status()).isEqualTo(200);assertThat(edited.data().path("enabled").asBoolean()).isFalse();assertThat(edited.data().path("version").asInt()).isEqualTo(3);
        var unverified=criteria(key+"email",false,true,"IMMEDIATE");assertThat(request("POST",SEARCHES,unverified,user.access()).status()).isEqualTo(400);
        var inbox=request("GET","/api/notifications",null,user.access()).data();assertThat(inbox.path("totalElements").asInt()).isZero();
        var spec=request("GET","/api-docs",null,null).body();
        assertThat(spec.path("paths").path("/api/job-seeker/saved-searches/{searchId}").path("put").path("security").toString()).contains("bearer-jwt");
        assertThat(spec.path("components").path("schemas").path("SavedSearch").path("properties").propertyNames()).contains("inAppEnabled","emailEnabled","emailFrequency","version");
    }
    @Test void immediateEmailDeduplicatesOverlappingSearchesAndRepublication()throws Exception{
        var user=account("job-seeker",true);var employer=account("employer",false);String key="instant-"+UUID.randomUUID();
        save(user,criteria(key,true,true,"IMMEDIATE"));var second=criteria(key,false,true,"DAILY");second.put("location","Bangkok");save(user,second);
        String job=job(employer,key+" Engineer");assertThat(count(user,"saved_search_email_matches")).isEqualTo(2);
        try(var pool=Executors.newFixedThreadPool(2)){
            var tasks=List.<Callable<Void>>of(()->{queue.queueDue(20);return null;},()->{queue.queueDue(20);return null;});
            for(var result:pool.invokeAll(tasks))result.get();
        }
        var mail=claim(user);assertThat(mail.body()).contains("/jobs/"+job,key).doesNotContain("#token=");outbox.delivered(mail.id(),mail.leaseId());
        queue.queueDue(20);assertThat(count(user,"job_alert_email_claims")).isEqualTo(1);
        assertThat(jdbc.queryForObject("select count(*) from email_outbox where user_id=? and purpose='JOB_ALERT'",Long.class,user.id())).isEqualTo(1);
        request("PATCH","/api/jobs/"+job+"/status",Map.of("status","CLOSED"),employer.access());request("PATCH","/api/jobs/"+job+"/status",Map.of("status","ACTIVE"),employer.access());
        assertThat(count(user,"saved_search_email_matches")).isEqualTo(2);
        assertThat(request("GET","/api/notifications",null,user.access()).data().path("totalElements").asInt()).isEqualTo(1);
    }
    @Test void dailyAndWeeklyUseUtcBoundariesAndCombineDueJobsIntoADigest()throws Exception{
        var user=account("job-seeker",true);var employer=account("employer",false);String key="digest-"+UUID.randomUUID();
        save(user,criteria(key+"daily",false,true,"DAILY"));save(user,criteria(key+"weekly",false,true,"WEEKLY"));
        String daily=job(employer,key+"daily"),weekly=job(employer,key+"weekly");
        assertThat(jdbc.queryForObject("select due_at=(date_trunc('day',created_at at time zone 'UTC')+interval '1 day') at time zone 'UTC' from saved_search_email_matches where recipient_id=? and job_id=?",Boolean.class,user.id(),UUID.fromString(daily))).isTrue();
        assertThat(jdbc.queryForObject("select due_at=(date_trunc('week',created_at at time zone 'UTC')+interval '1 week') at time zone 'UTC' from saved_search_email_matches where recipient_id=? and job_id=?",Boolean.class,user.id(),UUID.fromString(weekly))).isTrue();
        queue.queueDue(20);assertThat(count(user,"job_alert_email_claims")).isZero();
        jdbc.update("update saved_search_email_matches set due_at=now()-interval '1 second' where recipient_id=?",user.id());
        var mail=claim(user);assertThat(mail.body()).contains("/jobs/"+daily,"/jobs/"+weekly);assertThat(count(user,"job_alert_email_claims")).isEqualTo(2);outbox.delivered(mail.id(),mail.leaseId());
    }
    @Test void editsAndDeletionRemoveItemsFromQueuedAndRetriedMail()throws Exception{
        var user=account("job-seeker",true);var employer=account("employer",false);String key="cancel-"+UUID.randomUUID();
        var aInput=criteria(key+"A",false,true,"IMMEDIATE");var bInput=criteria(key+"B",false,true,"IMMEDIATE");
        String a=save(user,aInput).path("id").asText(),b=save(user,bInput).path("id").asText();
        String aJob=job(employer,key+"A"),bJob=job(employer,key+"B");queue.queueDue(20);
        aInput.put("emailEnabled",false);assertThat(request("PUT",SEARCHES+"/"+a,Map.of("search",aInput,"expectedVersion",1),user.access()).status()).isEqualTo(200);
        var mail=claim(user);assertThat(mail.body()).contains("/jobs/"+bJob).doesNotContain("/jobs/"+aJob);outbox.failed(mail.id(),mail.leaseId());
        assertThat(request("DELETE",SEARCHES+"/"+b,null,user.access()).status()).isEqualTo(200);
        jdbc.update("update email_outbox set next_attempt_at='1800-01-01' where id=?",mail.id());assertThat(outbox.claim(1)).noneMatch(value->value.recipient().equals(user.email()));
        assertThat(jdbc.queryForObject("select state from email_outbox where id=?",String.class,mail.id())).isEqualTo("FAILED");assertThat(jdbc.queryForObject("select body from email_outbox where id=?",String.class,mail.id())).isNull();
    }
    @Test void pausingAndResumingCannotSendOldPendingMatches()throws Exception{
        var user=account("job-seeker",true);var employer=account("employer",false);String key="pause-"+UUID.randomUUID();
        String id=save(user,criteria(key,false,true,"DAILY")).path("id").asText();String old=job(employer,key+" old");
        request("PATCH",SEARCHES+"/"+id,Map.of("enabled",false),user.access());request("PATCH",SEARCHES+"/"+id,Map.of("enabled",true),user.access());
        jdbc.update("update saved_search_email_matches set due_at=now()-interval '1 second' where recipient_id=?",user.id());queue.queueDue(20);assertThat(count(user,"job_alert_email_claims")).isZero();
        String fresh=job(employer,key+" fresh");jdbc.update("update saved_search_email_matches set due_at=now()-interval '1 second' where recipient_id=?",user.id());
        var mail=claim(user);assertThat(mail.body()).contains("/jobs/"+fresh).doesNotContain("/jobs/"+old);outbox.delivered(mail.id(),mail.leaseId());
    }
    @Test void closedJobsAndBannedRecipientsNeverMatureIntoMail()throws Exception{
        var user=account("job-seeker",true);var employer=account("employer",false);String key="exclude-"+UUID.randomUUID();
        save(user,criteria(key,false,true,"DAILY"));String closed=job(employer,key+" closed"),banned=job(employer,key+" banned");
        request("PATCH","/api/jobs/"+closed+"/status",Map.of("status","CLOSED"),employer.access());
        jdbc.update("update users set banned=true where id=?",user.id());jdbc.update("update saved_search_email_matches set due_at=now()-interval '1 second' where recipient_id=?",user.id());queue.queueDue(20);
        assertThat(count(user,"job_alert_email_claims")).isZero();assertThat(jdbc.queryForObject("select count(*) from saved_search_email_matches where recipient_id=? and state='CANCELLED'",Long.class,user.id())).isEqualTo(2);
    }
    @Test void concurrentEditsHaveOneWinnerAndDuplicateEditsRollback()throws Exception{
        var user=account("job-seeker",false);String key="concurrent-edit-"+UUID.randomUUID();var input=criteria(key,true,false,"IMMEDIATE");String id=save(user,input).path("id").asText();
        try(var pool=Executors.newFixedThreadPool(2)){
            var body=Map.of("search",input,"expectedVersion",1);var tasks=List.<Callable<Integer>>of(()->request("PUT",SEARCHES+"/"+id,body,user.access()).status(),()->request("PUT",SEARCHES+"/"+id,body,user.access()).status());
            var statuses=new ArrayList<Integer>();for(var result:pool.invokeAll(tasks))statuses.add(result.get());assertThat(statuses).containsExactlyInAnyOrder(200,409);
        }
        var other=criteria(key+"other",false,false,"IMMEDIATE");String otherId=save(user,other).path("id").asText();
        assertThat(request("PUT",SEARCHES+"/"+otherId,Map.of("search",input,"expectedVersion",1),user.access()).status()).isEqualTo(409);
        assertThat(jdbc.queryForObject("select version from saved_searches where id=?",Integer.class,UUID.fromString(otherId))).isEqualTo(1);
    }
}
