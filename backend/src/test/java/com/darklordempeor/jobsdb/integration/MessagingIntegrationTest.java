package com.darklordempeor.jobsdb.integration;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.HttpMethod;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.JsonNode;
import com.darklordempeor.jobsdb.application.usecase.messaging.MessagingUseCase;
import com.darklordempeor.jobsdb.application.model.MessagingModels.Send;
import java.util.*;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

@EnabledIfEnvironmentVariable(named="JOBSDB_INTEGRATION_TESTS",matches="true")
@AutoConfigureMockMvc
@SpringBootTest(properties={"spring.datasource.url=${TEST_DATABASE_URL:jdbc:postgresql://127.0.0.1:55439/jobsdb_test}","spring.datasource.username=${TEST_DATABASE_USER:jobsdb}","spring.datasource.password=${TEST_DATABASE_PASSWORD:}","account.mail-enabled=false"})
class MessagingIntegrationTest {
    @Autowired MockMvc mvc; @Autowired ObjectMapper json; @MockitoSpyBean JdbcTemplate jdbc; @Autowired MessagingUseCase messages;
    @Autowired org.springframework.transaction.PlatformTransactionManager transactions;
    record Account(String token,UUID id){}
    record Fixture(Account employer,Account candidate,UUID job,UUID application){}
    record Reply(int status,JsonNode body,String cache){JsonNode data(){return body.path("data");}}
    private Reply request(String method,String path,Object body,String token)throws Exception{
        assertThat(jdbc.queryForObject("select current_database()",String.class)).isEqualTo("jobsdb_test");String[] target=path.split("\\?",2);
        var builder=org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request(HttpMethod.valueOf(method),target[0]).contentType("application/json");
        if(target.length==2)for(String pair:target[1].split("&")){var parts=pair.split("=",2);builder.queryParam(parts[0],parts.length==1?"":parts[1]);}
        if(body!=null)builder.content(json.writeValueAsString(body));if(token!=null)builder.header("Authorization","Bearer "+token);
        var response=mvc.perform(builder).andReturn().getResponse();return new Reply(response.getStatus(),json.readTree(response.getContentAsString()),response.getHeader("Cache-Control"));
    }
    private Account account(String role)throws Exception{
        String email="message-it-"+UUID.randomUUID()+"@example.com";var reply=request("POST","/api/auth/register/"+role,Map.of("email",email,"password","TestPassword123!","displayName","Submitted Message Name"),null);assertThat(reply.status()).isEqualTo(200);
        return new Account(reply.data().path("accessToken").asText(),jdbc.queryForObject("select id from users where email=?",UUID.class,email));
    }
    private Fixture fixture()throws Exception{
        var employer=account("employer");var candidate=account("job-seeker");return fixture(employer,candidate);
    }
    private Fixture fixture(Account employer,Account candidate)throws Exception{
        var job=request("POST","/api/jobs",Map.of("title","Messaging "+UUID.randomUUID(),"description","Conversation test","location","Bangkok"),employer.token());assertThat(job.status()).isEqualTo(200);UUID id=UUID.fromString(job.data().path("id").asText());
        assertThat(request("PATCH","/api/jobs/"+id+"/status",Map.of("status","ACTIVE"),employer.token()).status()).isEqualTo(200);
        var app=request("POST","/api/applications",Map.of("jobId",id),candidate.token());assertThat(app.status()).isEqualTo(200);return new Fixture(employer,candidate,id,UUID.fromString(app.data().path("id").asText()));
    }
    private String path(Fixture f,boolean employer){return "/api/"+(employer?"employer":"job-seeker")+"/applications/"+f.application()+"/messages";}
    private Reply send(Fixture f,boolean employer,UUID key,String body)throws Exception{return request("POST",path(f,employer),Map.of("clientMessageId",key,"body",body),employer?f.employer().token():f.candidate().token());}
    private Reply conversation(Fixture f,boolean employer)throws Exception{return request("GET",path(f,employer),null,employer?f.employer().token():f.candidate().token());}
    private JsonNode inbox(Account user,boolean employer)throws Exception{return request("GET","/api/"+(employer?"employer":"job-seeker")+"/messages",null,user.token()).data();}
    private long messageCount(Fixture f){return jdbc.queryForObject("select count(*) from application_messages where application_id=?",Long.class,f.application());}
    private long notificationCount(Account user){return jdbc.queryForObject("select count(*) from notifications where recipient_id=? and kind='APPLICATION_MESSAGE'",Long.class,user.id());}

    @Test void participantBoundariesHideOtherApplicationsAndExposeOnlySafeMessageFields()throws Exception{
        var f=fixture();var outsider=account("job-seeker");var otherEmployer=account("employer");
        var empty=conversation(f,false);assertThat(empty.status()).isEqualTo(200);assertThat(empty.cache()).contains("no-store");assertThat(empty.data().path("messages").path("content").size()).isZero();assertThat(empty.data().path("thread").path("canSend").asBoolean()).isTrue();
        for(String method:List.of("GET","POST","PUT")){
            String suffix=method.equals("PUT")?"/read":"";Object body=method.equals("POST")?Map.of("clientMessageId",UUID.randomUUID(),"body","Outsider"):method.equals("PUT")?Map.of("throughSequence",0):null;
            assertThat(request(method,path(f,false)+suffix,body,outsider.token()).status()).isEqualTo(404);assertThat(request(method,path(f,true)+suffix,body,otherEmployer.token()).status()).isEqualTo(404);
        }
        assertThat(request("GET",path(f,false),null,null).status()).isIn(401,403);assertThat(request("GET",path(f,false),null,f.employer().token()).status()).isEqualTo(403);
        var sent=send(f,false,UUID.randomUUID(),"  สวัสดี\r\n<script>alert(1)</script>  ");assertThat(sent.status()).isEqualTo(200);assertThat(sent.data().propertyNames()).containsExactlyInAnyOrder("id","sequence","sender","body","createdAt");assertThat(sent.data().path("body").asText()).isEqualTo("สวัสดี\n<script>alert(1)</script>");
        assertThat(conversation(f,true).data().toString()).doesNotContain("actorUserId","senderId","clientMessageId","applicantEmail","internalNote","resumeUrl");assertThat(inbox(outsider,false).path("threads").path("totalElements").asInt()).isZero();
    }
    @Test void unreadWatermarksAreExplicitMonotonicAndCannotPreReadFutureMessages()throws Exception{
        var f=fixture();send(f,false,UUID.randomUUID(),"Candidate private text");assertThat(inbox(f.candidate(),false).path("unreadCount").asLong()).isZero();assertThat(inbox(f.employer(),true).path("unreadCount").asLong()).isEqualTo(1);
        conversation(f,true);assertThat(inbox(f.employer(),true).path("unreadCount").asLong()).isEqualTo(1);
        var read=request("PUT",path(f,true)+"/read",Map.of("throughSequence",1),f.employer().token());assertThat(read.status()).isEqualTo(200);assertThat(read.data().path("thread").path("unreadCount").asLong()).isZero();
        send(f,true,UUID.randomUUID(),"Employer reply");assertThat(inbox(f.candidate(),false).path("unreadCount").asLong()).isEqualTo(1);request("PUT",path(f,false)+"/read",Map.of("throughSequence",2),f.candidate().token());request("PUT",path(f,false)+"/read",Map.of("throughSequence",0),f.candidate().token());
        send(f,true,UUID.randomUUID(),"New after read");var current=conversation(f,false).data().path("thread");assertThat(current.path("readThroughSequence").asLong()).isEqualTo(2);assertThat(current.path("unreadCount").asLong()).isEqualTo(1);
        assertThat(request("PUT",path(f,false)+"/read",Map.of("throughSequence",99),f.candidate().token()).status()).isEqualTo(400);
        var alerts=request("GET","/api/notifications",null,f.employer().token()).data().path("content");boolean found=false;for(var alert:alerts)if(alert.path("kind").asText().equals("APPLICATION_MESSAGE")){found=true;assertThat(alert.path("message").asText()).doesNotContain("Candidate private text");assertThat(alert.path("href").asText()).isEqualTo("/employer/messages?applicationId="+f.application());}assertThat(found).isTrue();
    }
    @Test void concurrentSameKeyRetriesCreateOneMessageAndTerminalReplaysStayIdempotent()throws Exception{
        var f=fixture();UUID key=UUID.randomUUID();
        try(var pool=java.util.concurrent.Executors.newFixedThreadPool(2)){
            var gate=new java.util.concurrent.CountDownLatch(1);var a=pool.submit(()->{gate.await();return messages.send(f.candidate().id(),false,f.application(),new Send(key,"One send"));});var b=pool.submit(()->{gate.await();return messages.send(f.candidate().id(),false,f.application(),new Send(key,"One send"));});gate.countDown();assertThat(a.get(20,java.util.concurrent.TimeUnit.SECONDS).id()).isEqualTo(b.get(20,java.util.concurrent.TimeUnit.SECONDS).id());
        }
        assertThat(messageCount(f)).isEqualTo(1);assertThat(notificationCount(f.employer())).isEqualTo(1);assertThat(send(f,false,key,"Changed").status()).isEqualTo(409);
        for(String status:List.of("REJECTED","HIRED","WITHDRAWN")){
            jdbc.update("update applications set status=? where id=?",status,f.application());assertThat(conversation(f,false).data().path("thread").path("canSend").asBoolean()).isFalse();assertThat(send(f,false,key,"One send").status()).isEqualTo(200);assertThat(send(f,false,UUID.randomUUID(),"New blocked").status()).isEqualTo(409);
        }
        assertThat(messageCount(f)).isEqualTo(1);assertThat(notificationCount(f.employer())).isEqualTo(1);
    }
    @Test void concurrentDistinctSendsHaveUniqueSequencesAndSafeNewestFirstPagination()throws Exception{
        var f=fixture();try(var pool=java.util.concurrent.Executors.newFixedThreadPool(4)){
            var tasks=new ArrayList<java.util.concurrent.Future<?>>();for(int i=0;i<10;i++){final int index=i;tasks.add(pool.submit(()->messages.send(f.candidate().id(),false,f.application(),new Send(UUID.randomUUID(),"Message "+index))));}for(var task:tasks)task.get(20,java.util.concurrent.TimeUnit.SECONDS);
        }
        assertThat(jdbc.queryForList("select sequence from application_messages where application_id=? order by sequence",Long.class,f.application())).containsExactly(1L,2L,3L,4L,5L,6L,7L,8L,9L,10L);
        var page=request("GET",path(f,true)+"?page=1&size=3",null,f.employer().token()).data().path("messages");assertThat(page.path("totalElements").asInt()).isEqualTo(10);var sequence=new ArrayList<Long>();page.path("content").forEach(row->sequence.add(row.path("sequence").asLong()));assertThat(sequence).containsExactly(7L,6L,5L);assertThat(inbox(f.employer(),true).path("unreadCount").asLong()).isEqualTo(10);
    }
    @Test void notificationFailureRollsBackMessageSequenceAndAllowsSafeRetry()throws Exception{
        var f=fixture();UUID key=UUID.randomUUID();doAnswer(invocation->{invocation.callRealMethod();throw new org.springframework.dao.DataAccessResourceFailureException("Forced after notification write");}).when(jdbc).update(org.mockito.ArgumentMatchers.argThat((String sql)->sql.stripLeading().startsWith("insert into notifications")),org.mockito.ArgumentMatchers.any(Object[].class));
        assertThatThrownBy(()->messages.send(f.candidate().id(),false,f.application(),new Send(key,"Atomic send"))).isInstanceOf(org.springframework.dao.DataAccessResourceFailureException.class);
        assertThat(messageCount(f)).isZero();assertThat(notificationCount(f.employer())).isZero();reset(jdbc);assertThat(send(f,false,key,"Atomic send").data().path("sequence").asLong()).isEqualTo(1);assertThat(notificationCount(f.employer())).isEqualTo(1);
    }
    @Test void closedJobsAllowExistingActiveConversationsButBannedCounterpartPreventsNewSends()throws Exception{
        var f=fixture();assertThat(request("PATCH","/api/jobs/"+f.job()+"/status",Map.of("status","CLOSED"),f.employer().token()).status()).isEqualTo(200);UUID key=UUID.randomUUID();assertThat(send(f,false,key,"Existing application").status()).isEqualTo(200);
        jdbc.update("update users set banned=true where id=?",f.employer().id());assertThat(conversation(f,false).data().path("thread").path("canSend").asBoolean()).isFalse();assertThat(send(f,false,UUID.randomUUID(),"Blocked").status()).isEqualTo(409);assertThat(send(f,false,key,"Existing application").status()).isEqualTo(200);assertThat(conversation(f,true).status()).isIn(401,403);
        jdbc.update("update users set banned=false,role='ROLE_ADMIN' where id=?",f.employer().id());assertThat(conversation(f,false).data().path("thread").path("canSend").asBoolean()).isFalse();
    }
    @Test void inboxIsOwnedPagedAndDeletionRemovesConversationData()throws Exception{
        var first=fixture();var second=fixture(first.employer(),first.candidate());send(first,true,UUID.randomUUID(),"Older thread");send(second,true,UUID.randomUUID(),"Newer thread");jdbc.update("update application_messages set created_at=now()-interval '1 hour' where application_id=?",first.application());
        var page=request("GET","/api/job-seeker/messages?size=1&page=1",null,first.candidate().token()).data();assertThat(page.path("threads").path("totalElements").asInt()).isEqualTo(2);assertThat(page.path("threads").path("content").get(0).path("applicationId").asText()).isEqualTo(first.application().toString());assertThat(page.path("unreadCount").asLong()).isEqualTo(2);
        request("PUT",path(first,false)+"/read",Map.of("throughSequence",1),first.candidate().token());jdbc.update("delete from applications where id=?",first.application());assertThat(messageCount(first)).isZero();assertThat(jdbc.queryForObject("select count(*) from application_message_reads where application_id=?",Long.class,first.application())).isZero();assertThat(conversation(first,false).status()).isEqualTo(404);assertThat(inbox(first.candidate(),false).path("threads").path("totalElements").asInt()).isEqualTo(1);
    }
    @Test void validationAndOpenApiDescribePlainMessagesWithoutInternalKeys()throws Exception{
        var f=fixture();for(Object body:List.of(Map.of("body","No key"),Map.of("clientMessageId",UUID.randomUUID(),"body"," "),Map.of("clientMessageId",UUID.randomUUID(),"body","x".repeat(2001)),Map.of("clientMessageId",UUID.randomUUID(),"body","a\u0000b")))assertThat(request("POST",path(f,false),body,f.candidate().token()).status()).isEqualTo(400);
        assertThat(request("PUT",path(f,false)+"/read",Map.of(),f.candidate().token()).status()).isEqualTo(400);assertThat(request("PUT",path(f,false)+"/read",Map.of("throughSequence",-1),f.candidate().token()).status()).isEqualTo(400);
        var spec=request("GET","/api-docs",null,null).body();assertThat(spec.path("components").path("schemas").path("ApplicationMessage").path("properties").propertyNames()).containsExactlyInAnyOrder("id","sequence","sender","body","createdAt");assertThat(spec.path("paths").path("/api/job-seeker/applications/{id}/messages").path("post").path("description").asText()).contains("retries","commit together");
    }
    @Test void inboxUsesMessageInsertionTimeRatherThanAnEarlierTransactionStart()throws Exception{
        var first=fixture();var second=fixture(first.employer(),first.candidate());
        var started=new java.util.concurrent.CountDownLatch(1);var allowSend=new java.util.concurrent.CountDownLatch(1);
        try(var pool=java.util.concurrent.Executors.newSingleThreadExecutor()){
            var delayed=pool.submit(()->new org.springframework.transaction.support.TransactionTemplate(transactions).execute(tx->{
                jdbc.queryForObject("select now()",java.sql.Timestamp.class);started.countDown();
                try{if(!allowSend.await(20,java.util.concurrent.TimeUnit.SECONDS))throw new IllegalStateException("Send gate timed out");}catch(InterruptedException error){java.lang.Thread.currentThread().interrupt();throw new IllegalStateException(error);}
                return messages.send(first.employer().id(),true,first.application(),new Send(UUID.randomUUID(),"Inserted last"));
            }));
            try{assertThat(started.await(20,java.util.concurrent.TimeUnit.SECONDS)).isTrue();assertThat(send(second,true,UUID.randomUUID(),"Inserted first").status()).isEqualTo(200);}finally{allowSend.countDown();}
            delayed.get(20,java.util.concurrent.TimeUnit.SECONDS);
        }
        assertThat(inbox(first.candidate(),false).path("threads").path("content").get(0).path("applicationId").asText()).isEqualTo(first.application().toString());
    }
}
