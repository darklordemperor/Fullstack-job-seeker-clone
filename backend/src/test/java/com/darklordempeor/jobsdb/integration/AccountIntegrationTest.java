package com.darklordempeor.jobsdb.integration;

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
import com.darklordempeor.jobsdb.application.port.MailOutboxPort;
import com.darklordempeor.jobsdb.domain.service.AccountTokens;
import java.util.*;
import java.util.concurrent.*;
import static org.assertj.core.api.Assertions.*;

@EnabledIfEnvironmentVariable(named="JOBSDB_INTEGRATION_TESTS",matches="true")
@AutoConfigureMockMvc
@SpringBootTest(properties={
    "spring.datasource.url=${TEST_DATABASE_URL:jdbc:postgresql://127.0.0.1:55439/jobsdb_test}",
    "spring.datasource.username=${TEST_DATABASE_USER:jobsdb}",
    "spring.datasource.password=${TEST_DATABASE_PASSWORD:}",
    "jwt.secret=integration-test-key-only-not-for-production-at-least-64-characters",
    "account.mail-enabled=false"
})
class AccountIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired ObjectMapper json;
    @Autowired MailOutboxPort outbox;
    record Reply(int status,JsonNode body){JsonNode data(){return body.path("data");}}
    record Account(UUID id,String email,String access,String refresh){}
    private Reply request(String method,String path,Object body,String access)throws Exception{
        assertThat(jdbc.queryForObject("select current_database()",String.class)).isEqualTo("jobsdb_test");
        var builder=org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request(HttpMethod.valueOf(method),path).contentType("application/json");
        if(access!=null)builder.header("Authorization","Bearer "+access);
        if(body!=null)builder.content(json.writeValueAsString(body));
        var response=mvc.perform(builder).andReturn().getResponse();
        return new Reply(response.getStatus(),json.readTree(response.getContentAsString()));
    }
    private Account register()throws Exception{
        String email="account-"+UUID.randomUUID()+"@example.com";
        var reply=request("POST","/api/auth/register/job-seeker",Map.of("email",email,"password","OriginalPassword123!","displayName","Account Test"),null);
        assertThat(reply.status()).isEqualTo(200);
        return new Account(jdbc.queryForObject("select id from users where email=?",UUID.class,email),email,reply.data().path("accessToken").asText(),reply.data().path("refreshToken").asText());
    }
    private String token(Account user,String purpose){
        String body=jdbc.queryForObject("select body from email_outbox where user_id=? and purpose=? order by created_at desc,id limit 1",String.class,user.id(),purpose);
        var matcher=java.util.regex.Pattern.compile("#token=([A-Za-z0-9_-]{43})").matcher(body);
        assertThat(matcher.find()).isTrue();return matcher.group(1);
    }
    @Test void verificationIsPrivateExpiringPurposeBoundAndSingleUse()throws Exception{
        var user=register();String raw=token(user,"VERIFY_EMAIL");
        assertThat(jdbc.queryForObject("select token_hash from account_actions where user_id=?",String.class,user.id())).isEqualTo(AccountTokens.hash(raw));
        assertThat(request("GET","/api/account/security",null,null).status()).isEqualTo(401);
        assertThat(request("GET","/api/account/security",null,user.access()).data().path("verified").asBoolean()).isFalse();
        assertThat(request("POST","/api/account/verification",Map.of(),user.access()).data().path("queued").asBoolean()).isFalse();
        assertThat(request("POST","/api/auth/password/reset",Map.of("token",raw,"password","NewPassword123!"),null).status()).isEqualTo(400);
        assertThat(request("POST","/api/auth/verify-email",Map.of("token",raw),null).status()).isEqualTo(200);
        assertThat(request("POST","/api/auth/verify-email",Map.of("token",raw),null).status()).isEqualTo(400);
        var status=request("GET","/api/account/security",null,user.access()).data();
        assertThat(status.path("verified").asBoolean()).isTrue();
        assertThat(status.propertyNames()).containsExactlyInAnyOrder("email","verified","deliveryState");
        var expired=register();String old=token(expired,"VERIFY_EMAIL");
        jdbc.update("update account_actions set created_at=now()-interval '2 hours',expires_at=now()-interval '1 hour' where user_id=?",expired.id());
        assertThat(request("POST","/api/auth/verify-email",Map.of("token",old),null).status()).isEqualTo(400);
        assertThat(request("POST","/api/account/verification",Map.of(),expired.access()).data().path("queued").asBoolean()).isTrue();
        assertThat(request("POST","/api/auth/verify-email",Map.of("token",old),null).status()).isEqualTo(400);
    }
    @Test void recoveryAndChangeRevokeBothTokenPurposesWithoutRevealingAccountExistence()throws Exception{
        var user=register();var other=register();
        var known=request("POST","/api/auth/password/request",Map.of("email",user.email()),null);
        var unknown=request("POST","/api/auth/password/request",Map.of("email",UUID.randomUUID()+"@example.com"),null);
        assertThat(known.status()).isEqualTo(200);assertThat(unknown.body().path("message")).isEqualTo(known.body().path("message"));assertThat(known.data().isNull()).isTrue();
        String reset=token(user,"RESET_PASSWORD");
        assertThat(request("POST","/api/auth/password/reset",Map.of("token",reset,"password","NewPassword123!"),null).status()).isEqualTo(200);
        assertThat(request("GET","/api/account/security",null,user.access()).status()).isEqualTo(401);
        assertThat(request("POST","/api/auth/refresh-token",Map.of("refreshToken",user.refresh()),null).status()).isEqualTo(401);
        assertThat(request("GET","/api/account/security",null,other.access()).status()).isEqualTo(200);
        assertThat(request("POST","/api/auth/password/reset",Map.of("token",reset,"password","AnotherPassword123!"),null).status()).isEqualTo(400);
        assertThat(request("POST","/api/auth/login",Map.of("email",user.email(),"password","OriginalPassword123!"),null).status()).isEqualTo(401);
        String access=request("POST","/api/auth/login",Map.of("email",user.email(),"password","NewPassword123!"),null).data().path("accessToken").asText();
        assertThat(request("POST","/api/account/password",Map.of("currentPassword","wrong","password","Replacement123!"),access).status()).isEqualTo(400);
        assertThat(request("POST","/api/account/password",Map.of("currentPassword","NewPassword123!","password","Replacement123!"),access).status()).isEqualTo(200);
        assertThat(request("GET","/api/account/security",null,access).status()).isEqualTo(401);
    }
    @Test void concurrentVerificationHasOneWinner()throws Exception{
        var user=register();String raw=token(user,"VERIFY_EMAIL");
        try(var pool=Executors.newFixedThreadPool(2)){
            var tasks=List.<Callable<Integer>>of(()->request("POST","/api/auth/verify-email",Map.of("token",raw),null).status(),()->request("POST","/api/auth/verify-email",Map.of("token",raw),null).status());
            var statuses=new ArrayList<Integer>();for(var result:pool.invokeAll(tasks))statuses.add(result.get());
            assertThat(statuses).containsExactlyInAnyOrder(200,400);
        }
    }
    @Test void outboxUsesLeasesBackoffAndScrubsDeliveredBodies()throws Exception{
        var user=register();jdbc.update("update email_outbox set next_attempt_at='2000-01-01' where user_id=?",user.id());
        var mail=outbox.claim(1).getFirst();assertThat(mail.recipient()).isEqualTo(user.email());
        outbox.delivered(mail.id(),UUID.randomUUID());
        assertThat(jdbc.queryForObject("select state from email_outbox where id=?",String.class,mail.id())).isEqualTo("SENDING");
        outbox.failed(mail.id(),mail.leaseId());
        assertThat(jdbc.queryForObject("select next_attempt_at>now() from email_outbox where id=?",Boolean.class,mail.id())).isTrue();
        jdbc.update("update email_outbox set next_attempt_at='2000-01-01' where id=?",mail.id());
        var second=outbox.claim(1).getFirst();outbox.delivered(second.id(),second.leaseId());
        assertThat(jdbc.queryForObject("select body from email_outbox where id=?",String.class,mail.id())).isNull();
        assertThat(jdbc.queryForObject("select state from email_outbox where id=?",String.class,mail.id())).isEqualTo("SENT");
    }
    @Test void recoveryExpiryAndPasswordValidationDoNotConsumeUsableLinks()throws Exception{
        var user=register();request("POST","/api/auth/password/request",Map.of("email",user.email()),null);
        String reset=token(user,"RESET_PASSWORD");
        assertThat(request("POST","/api/auth/password/reset",Map.of("token",reset,"password","ก".repeat(25)),null).status()).isEqualTo(400);
        assertThat(request("POST","/api/auth/password/reset",Map.of("token",reset,"password","ก".repeat(24)),null).status()).isEqualTo(200);
        var expired=register();request("POST","/api/auth/password/request",Map.of("email",expired.email()),null);
        String old=token(expired,"RESET_PASSWORD");
        jdbc.update("update account_actions set created_at=now()-interval '2 hours',expires_at=now()-interval '1 hour' where user_id=? and purpose='RESET_PASSWORD'",expired.id());
        assertThat(request("POST","/api/auth/password/reset",Map.of("token",old,"password","NewPassword123!"),null).status()).isEqualTo(400);
        var spec=request("GET","/api-docs",null,null).body();
        for(String path:List.of("/api/auth/verify-email","/api/auth/password/request","/api/auth/password/reset"))
            assertThat(spec.path("paths").path(path).path("post").path("security").toString()).doesNotContain("bearer-jwt");
    }
    @Test void expiredLeasesCanRetryButOldWorkersCannotAcknowledgeAndExhaustedMailIsScrubbed()throws Exception{
        var user=register();jdbc.update("update email_outbox set next_attempt_at='1990-01-01' where user_id=?",user.id());
        var first=outbox.claim(1).getFirst();
        jdbc.update("update email_outbox set lease_until=now()-interval '1 second' where id=?",first.id());
        var second=outbox.claim(1).getFirst();assertThat(second.id()).isEqualTo(first.id());assertThat(second.leaseId()).isNotEqualTo(first.leaseId());
        outbox.delivered(first.id(),first.leaseId());
        assertThat(jdbc.queryForObject("select state from email_outbox where id=?",String.class,first.id())).isEqualTo("SENDING");
        jdbc.update("update email_outbox set attempts=5 where id=?",second.id());outbox.failed(second.id(),second.leaseId());
        assertThat(jdbc.queryForObject("select state from email_outbox where id=?",String.class,second.id())).isEqualTo("FAILED");
        assertThat(jdbc.queryForObject("select body from email_outbox where id=?",String.class,second.id())).isNull();
        var expired=register();jdbc.update("update email_outbox set expires_at=now()-interval '1 second' where user_id=?",expired.id());outbox.expire();
        assertThat(jdbc.queryForObject("select body from email_outbox where user_id=?",String.class,expired.id())).isNull();
    }
    @Test void concurrentRecoveryConsumesTheLinkOnlyOnce()throws Exception{
        var user=register();request("POST","/api/auth/password/request",Map.of("email",user.email()),null);String raw=token(user,"RESET_PASSWORD");
        try(var pool=Executors.newFixedThreadPool(2)){
            var tasks=List.<Callable<Integer>>of(
                ()->request("POST","/api/auth/password/reset",Map.of("token",raw,"password","ConcurrentPassword123!"),null).status(),
                ()->request("POST","/api/auth/password/reset",Map.of("token",raw,"password","ConcurrentPassword123!"),null).status());
            var statuses=new ArrayList<Integer>();for(var result:pool.invokeAll(tasks))statuses.add(result.get());
            assertThat(statuses).containsExactlyInAnyOrder(200,400);
        }
        assertThat(jdbc.queryForObject("select session_version from users where id=?",Long.class,user.id())).isEqualTo(1);
    }
}
