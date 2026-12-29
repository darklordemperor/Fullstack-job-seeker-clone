package com.darklordempeor.jobsdb.domain.service;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;
class CompanyRulesTest {
    @Test void publishesOnlyHttpWebsitesWithoutEmbeddedCredentials(){
        for(String value:new String[]{null,""," ","javascript:alert(1)","ftp://example.com","https://user:password@example.com","https:///path","bad url"})assertThat(CompanyRules.publicWebsite(value)).isEmpty();
        for(String value:new String[]{"https://example.com","http://example.com/about","HTTPS://example.com"})assertThat(CompanyRules.publicWebsite(" "+value+" ")).isEqualTo(value);
    }
}
