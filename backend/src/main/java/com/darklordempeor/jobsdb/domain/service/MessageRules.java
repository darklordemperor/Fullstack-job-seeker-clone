package com.darklordempeor.jobsdb.domain.service;

import com.darklordempeor.jobsdb.domain.exception.DomainException;
import com.darklordempeor.jobsdb.domain.model.ApplicationStatus;

public final class MessageRules {
    private MessageRules() {}
    public static String body(String value) {
        if(value==null)throw new DomainException("Enter a message");
        String text=value.replace("\r\n","\n").strip();
        if(text.isEmpty()||text.length()>2000)throw new DomainException("Message must contain 1 to 2000 characters");
        if(text.chars().anyMatch(c->Character.isISOControl(c)&&c!='\n'&&c!='\t'))throw new DomainException("Message contains unsupported control characters");
        return text;
    }
    public static boolean canSend(ApplicationStatus status,boolean candidateActive,boolean employerActive) {
        return candidateActive&&employerActive&&(status==ApplicationStatus.SUBMITTED||status==ApplicationStatus.REVIEWING);
    }
}
