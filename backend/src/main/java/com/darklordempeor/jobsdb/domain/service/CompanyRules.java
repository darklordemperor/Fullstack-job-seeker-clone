package com.darklordempeor.jobsdb.domain.service;

import java.net.URI;

public final class CompanyRules {
    private CompanyRules() {}
    public static String publicWebsite(String value) {
        if(value==null||value.isBlank())return "";
        try {
            var uri=URI.create(value.trim());
            if((!"https".equalsIgnoreCase(uri.getScheme())&&!"http".equalsIgnoreCase(uri.getScheme()))||uri.getHost()==null||uri.getUserInfo()!=null)return "";
            return uri.toString();
        }catch(IllegalArgumentException ignored){return "";}
    }
}
