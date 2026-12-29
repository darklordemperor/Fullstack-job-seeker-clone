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
class CandidateDiscoveryIntegrationTest {
    @Autowired MockMvc mvc; @Autowired ObjectMapper json; @Autowired JdbcTemplate jdbc;
    record Reply(int status,JsonNode body,String cache){JsonNode data(){return body.path("data");}}
    record Account(String token,String id,String email){}
    private Reply request(String method,String path,Object body,String token)throws Exception{
        assertThat(jdbc.queryForObject("select current_database()",String.class)).isEqualTo("jobsdb_test");
        String[] target=path.split("\\?",2);
        var builder=org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request(HttpMethod.valueOf(method),target[0]).contentType("application/json");
        if(target.length==2)for(String pair:target[1].split("&")){var parts=pair.split("=",2);builder.queryParam(java.net.URLDecoder.decode(parts[0],java.nio.charset.StandardCharsets.UTF_8),parts.length==1?"":java.net.URLDecoder.decode(parts[1],java.nio.charset.StandardCharsets.UTF_8));}
        if(body!=null)builder.content(json.writeValueAsString(body));if(token!=null)builder.header("Authorization","Bearer "+token);
        var response=mvc.perform(builder).andReturn().getResponse();return new Reply(response.getStatus(),json.readTree(response.getContentAsString()),response.getHeader("Cache-Control"));
    }
    private Account account(String role)throws Exception{
        String email="discover-"+UUID.randomUUID()+"@example.com";
        var reply=request("POST","/api/auth/register/"+role,Map.of("email",email,"password","TestPassword123!","displayName","Discovery Test"),null);
        assertThat(reply.status()).isEqualTo(200);return new Account(reply.data().path("accessToken").asText(),jdbc.queryForObject("select id::text from users where email=?",String.class,email),email);
    }
    private void consent(Account candidate,String name,boolean enabled)throws Exception{
        assertThat(request("PUT","/api/job-seeker/settings",Map.of("displayName",name,"contactEmail","private-contact@example.com","discoverable",enabled,"recommendations",false),candidate.token()).status()).isEqualTo(200);
    }
    private void profile(Account candidate,String name,String location,List<String> skills)throws Exception{
        assertThat(request("PUT","/api/job-seeker/profile",Map.of("fullName",name,"phone","0812345678","location",location,"summary","Build reliable products","resumeUrl","https://private.example/resume.pdf","skills",skills.stream().map(skill->Map.of("name",skill)).toList(),"workExperiences",List.of(),"educations",List.of(),"languages",List.of(),"licenses",List.of()),candidate.token()).status()).isEqualTo(200);
    }
    private List<String> ids(JsonNode page){var ids=new ArrayList<String>();page.path("content").forEach(row->ids.add(row.path("id").asText()));return ids;}
    @Test void consentIsOffByDefaultAndRevocationRemovesSearchAndDirectReadWithoutLeakingPrivateFields()throws Exception{
        var employer=account("employer");var candidate=account("job-seeker");String name="Discover-"+UUID.randomUUID();profile(candidate,"Private legal name","Bangkok",List.of("Java","SQL"));String base="/api/employer/candidates";
        assertThat(ids(request("GET",base+"?q="+name,null,employer.token()).data())).isEmpty();
        assertThat(request("GET",base+"/"+candidate.id(),null,employer.token()).status()).isEqualTo(404);
        consent(candidate,name,true);var reply=request("GET",base+"?q="+name+"&location=bang&skill=java",null,employer.token());assertThat(reply.status()).isEqualTo(200);assertThat(reply.cache()).contains("no-store");assertThat(ids(reply.data())).containsExactly(candidate.id());
        var safe=reply.data().path("content").get(0);assertThat(safe.propertyNames()).containsExactlyInAnyOrder("id","displayName","location","summary","skills");assertThat(safe.toString()).doesNotContain(candidate.email(),"private-contact","0812345678","private.example","Private legal name");
        var direct=request("GET",base+"/"+candidate.id(),null,employer.token());assertThat(direct.data()).isEqualTo(safe);assertThat(direct.cache()).contains("no-store");
        consent(candidate,name,false);assertThat(ids(request("GET",base+"?q="+name,null,employer.token()).data())).isEmpty();assertThat(request("GET",base+"/"+candidate.id(),null,employer.token()).status()).isEqualTo(404);
        assertThat(request("GET","/api/job-seeker/profile",null,candidate.token()).data().path("phone").asText()).isEqualTo("0812345678");
        assertThat(request("GET","/api/job-seeker/profile",null,employer.token()).status()).isEqualTo(403);
    }
    @Test void literalFiltersCombineStablePaginationAndBansAreAlwaysRespected()throws Exception{
        var employer=account("employer");String key="Discovery-"+UUID.randomUUID();var a=account("job-seeker");var b=account("job-seeker");var c=account("job-seeker");
        profile(a,key+" A","Bangkok",List.of("SQL%_","Java"));profile(b,key+" B","Bangkok",List.of("Java"));profile(c,key+" C","Chiang Mai",List.of("Java"));
        consent(a,key+" A",true);consent(b,key+" B",true);consent(c,key+" C",true);String base="/api/employer/candidates?q="+key;
        var page=request("GET",base+"&location=Bangkok&skill=java&size=1&page=1",null,employer.token()).data();assertThat(ids(page)).containsExactly(b.id());assertThat(page.path("totalElements").asInt()).isEqualTo(2);
        assertThat(ids(request("GET",base+"&skill=SQL%25_",null,employer.token()).data())).containsExactly(a.id());
        assertThat(ids(request("GET",base+"&location=Bangkok&skill=Python",null,employer.token()).data())).isEmpty();
        jdbc.update("update users set banned=true where id=?",UUID.fromString(a.id()));assertThat(ids(request("GET",base,null,employer.token()).data())).containsExactly(b.id(),c.id());assertThat(request("GET","/api/employer/candidates/"+a.id(),null,employer.token()).status()).isEqualTo(404);
        jdbc.update("update users set banned=true where id=?",UUID.fromString(employer.id()));assertThat(request("GET",base,null,employer.token()).status()).isIn(401,403);
    }
    @Test void roleBoundariesValidationAndOpenApiPreserveTheSafeProjection()throws Exception{
        var candidate=account("job-seeker");var employer=account("employer");String base="/api/employer/candidates";
        assertThat(request("GET",base,null,null).status()).isIn(401,403);assertThat(request("GET",base,null,candidate.token()).status()).isEqualTo(403);
        assertThat(request("GET",base+"/"+candidate.id(),null,candidate.token()).status()).isEqualTo(403);
        for(String query:List.of("q="+"x".repeat(151),"location="+"x".repeat(181),"skill="+"x".repeat(121),"page=nope"))assertThat(request("GET",base+"?"+query,null,employer.token()).status()).isEqualTo(400);
        assertThat(request("GET",base+"?size=0&page=-1",null,employer.token()).status()).isEqualTo(200);
        var schema=request("GET","/api-docs",null,null).body().path("components").path("schemas").path("DiscoveredCandidate").path("properties");assertThat(schema.propertyNames()).containsExactlyInAnyOrder("id","displayName","location","summary","skills");
        assertThat(request("GET",base+"/"+employer.id(),null,employer.token()).status()).isEqualTo(404);
    }
    @Test void boundsSharedContentAndUsesOnlyTheDocumentedNameFallbacks()throws Exception{
        var employer=account("employer");var candidate=account("job-seeker");String name="Fallback-"+UUID.randomUUID();
        profile(candidate,name,"Bangkok",java.util.stream.IntStream.range(0,60).mapToObj(i->"Skill "+i).toList());consent(candidate,name,true);
        jdbc.update("update job_seeker_settings set display_name='' where user_id=?",UUID.fromString(candidate.id()));
        jdbc.update("update job_seeker_profiles set summary=? where user_id=?","s".repeat(2500),UUID.fromString(candidate.id()));
        String path="/api/employer/candidates/"+candidate.id();var shared=request("GET",path,null,employer.token()).data();
        assertThat(shared.path("displayName").asText()).isEqualTo(name);assertThat(shared.path("summary").asText()).hasSize(2000);assertThat(shared.path("skills").size()).isEqualTo(50);
        jdbc.update("update job_seeker_profiles set full_name=null where user_id=?",UUID.fromString(candidate.id()));
        assertThat(request("GET",path,null,employer.token()).data().path("displayName").asText()).isEqualTo("Candidate");
        jdbc.update("update users set role='ROLE_EMPLOYER' where id=?",UUID.fromString(candidate.id()));assertThat(request("GET",path,null,employer.token()).status()).isEqualTo(404);
    }
}
