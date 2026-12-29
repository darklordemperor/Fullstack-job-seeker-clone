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
class SearchIntegrationTest {
    @Autowired MockMvc mvc;@Autowired ObjectMapper json;@Autowired JdbcTemplate jdbc;
    record Reply(int status,JsonNode body){JsonNode data(){return body.path("data");}}
    private Reply request(String method,String path,Object body,String token)throws Exception{
        assertThat(jdbc.queryForObject("select current_database()",String.class)).isEqualTo("jobsdb_test");
        String[] target=path.split("\\?",2);
        var builder=org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request(HttpMethod.valueOf(method),target[0]).contentType("application/json");
        if(target.length==2)for(String pair:target[1].split("&")){
            var parts=pair.split("=",2);
            builder.queryParam(java.net.URLDecoder.decode(parts[0],java.nio.charset.StandardCharsets.UTF_8),parts.length==1?"":java.net.URLDecoder.decode(parts[1],java.nio.charset.StandardCharsets.UTF_8));
        }
        if(body!=null)builder.content(json.writeValueAsString(body));if(token!=null)builder.header("Authorization","Bearer "+token);
        var response=mvc.perform(builder).andReturn().getResponse();return new Reply(response.getStatus(),json.readTree(response.getContentAsString()));
    }
    private String account(String role)throws Exception{
        var reply=request("POST","/api/auth/register/"+role,Map.of("email","search-"+UUID.randomUUID()+"@example.com","password","TestPassword123!","displayName","Search Test"),null);
        assertThat(reply.status()).isEqualTo(200);return reply.data().path("accessToken").asText();
    }
    private String job(String employer,String title,Integer min,Integer max,String currency,String type,String mode,boolean active)throws Exception{
        var data=new HashMap<String,Object>();data.put("title",title);data.put("description","Literal search evidence");data.put("location","Bangkok");data.put("salaryMin",min);data.put("salaryMax",max);data.put("salaryCurrency",currency);data.put("employmentType",type);data.put("workMode",mode);
        var reply=request("POST","/api/jobs",data,employer);assertThat(reply.status()).isEqualTo(200);String id=reply.data().path("id").asText();
        if(active)assertThat(request("PATCH","/api/jobs/"+id+"/status",Map.of("status","ACTIVE"),employer).status()).isEqualTo(200);
        return id;
    }
    private List<String> ids(JsonNode page){var ids=new ArrayList<String>();page.path("content").forEach(row->ids.add(row.path("id").asText()));return ids;}
    private String encode(String value){return java.net.URLEncoder.encode(value,java.nio.charset.StandardCharsets.UTF_8);}
    @Test void publicFiltersUseLiteralTextInclusiveOverlapAndStableCurrencyScopedSorting()throws Exception{
        String employer=account("employer"),key="search-"+UUID.randomUUID();
        String a=job(employer,key+" A",100,200,"THB","FULL_TIME","REMOTE",true);
        String b=job(employer,key+" B",200,300,"THB","FULL_TIME","REMOTE",true);
        job(employer,key+" Other type",300,400,"THB","PART_TIME","ON_SITE",true);
        job(employer,key+" USD",100,200,"USD","FULL_TIME","REMOTE",true);
        String unknown=job(employer,key+" Unknown minimum",null,500,"THB","FULL_TIME","REMOTE",true);
        job(employer,key+" Legacy arrangement",100,500,"THB",null,null,true);
        job(employer,key+" Draft",500,600,"THB","FULL_TIME","REMOTE",false);
        String base="/api/jobs?q="+key+"&employmentType=FULL_TIME&workMode=REMOTE&currency=THB";
        var overlap=request("GET",base+"&salaryMin=200&salaryMax=200",null,null);assertThat(overlap.status()).isEqualTo(200);assertThat(ids(overlap.data())).containsExactlyInAnyOrder(a,b);
        assertThat(ids(request("GET",base+"&sort=SALARY_HIGH",null,null).data())).containsExactly(b,a,unknown);
        assertThat(ids(request("GET",base+"&sort=SALARY_LOW",null,null).data())).containsExactly(a,b,unknown);
        var page=request("GET",base+"&sort=SALARY_LOW&size=1&page=1",null,null).data();assertThat(ids(page)).containsExactly(b);assertThat(page.path("totalElements").asInt()).isEqualTo(3);
        assertThat(ids(request("GET",base+"&sort=OLDEST",null,null).data())).containsExactly(a,b,unknown);
        String literal=job(employer,key+" %_",null,null,null,null,null,true);
        assertThat(ids(request("GET","/api/jobs?q="+encode(key+" %_"),null,null).data())).containsExactly(literal);
        var owned=request("GET","/api/employer/jobs/"+a,null,employer).data();assertThat(owned.path("employmentType").asText()).isEqualTo("FULL_TIME");assertThat(owned.path("workMode").asText()).isEqualTo("REMOTE");
        var legacy=request("GET","/api/jobs/"+literal,null,null).data();assertThat(legacy.path("employmentType").isNull()).isTrue();assertThat(legacy.path("workMode").isNull()).isTrue();
    }
    @Test void savedMatchesAndFirstPublicationUseTheSameArrangementAndSalaryRules()throws Exception{
        String employer=account("employer"),candidate=account("job-seeker"),key="matching-"+UUID.randomUUID();
        var criteria=Map.of("name","Remote roles","query",key,"location","Bangkok","salaryMin",200,"salaryMax",200,"currency","THB","employmentType","FULL_TIME","workMode","REMOTE","sort","SALARY_HIGH");
        var saved=request("POST","/api/job-seeker/saved-searches",criteria,candidate);assertThat(saved.status()).isEqualTo(200);String search=saved.data().path("id").asText();
        String a=job(employer,key+" match",100,200,"THB","FULL_TIME","REMOTE",true);
        job(employer,key+" wrong mode",100,200,"THB","FULL_TIME","ON_SITE",true);
        job(employer,key+" wrong type",100,200,"THB","CONTRACT","REMOTE",true);
        job(employer,key+" wrong salary",300,400,"THB","FULL_TIME","REMOTE",true);
        var current=request("GET","/api/job-seeker/saved-searches/"+search+"/jobs",null,candidate).data();assertThat(ids(current)).containsExactly(a);
        var publicPage=request("GET","/api/jobs?q="+key+"&location=Bangkok&salaryMin=200&salaryMax=200&currency=THB&employmentType=FULL_TIME&workMode=REMOTE&sort=SALARY_HIGH",null,null).data();assertThat(ids(publicPage)).isEqualTo(ids(current));
        var inbox=request("GET","/api/notifications",null,candidate).data();assertThat(inbox.path("totalElements").asInt()).isEqualTo(1);assertThat(inbox.path("content").get(0).path("href").asText()).isEqualTo("/jobs/"+a);
        var duplicate=new HashMap<String,Object>(criteria);duplicate.put("sort","OLDEST");assertThat(request("POST","/api/job-seeker/saved-searches",duplicate,candidate).status()).isEqualTo(409);
        request("PATCH","/api/jobs/"+a+"/status",Map.of("status","CLOSED"),employer);request("PATCH","/api/jobs/"+a+"/status",Map.of("status","ACTIVE"),employer);
        assertThat(request("GET","/api/notifications",null,candidate).data().path("totalElements").asInt()).isEqualTo(1);
        assertThat(request("POST","/api/job-seeker/saved-searches",Map.of("name","Hybrid","workMode","HYBRID"),candidate).status()).isEqualTo(200);
        assertThat(request("GET","/api/job-seeker/saved-searches/"+search+"/jobs",null,account("job-seeker")).status()).isEqualTo(404);
    }
    @Test void invalidFiltersAndArbitrarySortExpressionsAreRejected()throws Exception{
        for(String query:List.of("salaryMin=-1&currency=THB","salaryMin=2&salaryMax=1&currency=THB","salaryMin=0","salaryMax=nope","currency=BAD1","sort=SALARY_HIGH","sort=SALARY_LOW","sort=salary_min%20desc","employmentType=BAD","workMode=BAD","q="+"x".repeat(151)))
            assertThat(request("GET","/api/jobs?"+query,null,null).status()).as(query).isEqualTo(400);
        assertThat(request("GET","/api/jobs?currency=thb&salaryMin=0&size=0&page=-1",null,null).status()).isEqualTo(200);
        var spec=request("GET","/api-docs",null,null).body();
        var parameters=new ArrayList<String>();spec.path("paths").path("/api/jobs").path("get").path("parameters").forEach(parameter->parameters.add(parameter.path("name").asText()));
        assertThat(parameters).contains("q","location","salaryMin","salaryMax","currency","employmentType","workMode","sort","page","size");
        assertThat(spec.path("components").path("schemas").path("JobResponse").path("properties").propertyNames()).contains("employmentType","workMode");
    }
}
