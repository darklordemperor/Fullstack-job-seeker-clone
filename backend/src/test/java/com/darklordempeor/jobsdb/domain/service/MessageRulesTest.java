package com.darklordempeor.jobsdb.domain.service;

import com.darklordempeor.jobsdb.domain.model.ApplicationStatus;
import com.darklordempeor.jobsdb.domain.exception.DomainException;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;

class MessageRulesTest {
    @Test void normalizesPlainTextAndBoundsUnicodeWithoutAcceptingControls() {
        assertThat(MessageRules.body("  สวัสดี\r\nHello\tteam  ")).isEqualTo("สวัสดี\nHello\tteam");assertThat(MessageRules.body("x".repeat(2000))).hasSize(2000);
        for(String invalid:new String[]{null,""," \n ","x".repeat(2001),"a\u0000b","a\rb","a\u007fb"})assertThatThrownBy(()->MessageRules.body(invalid)).isInstanceOf(DomainException.class);
    }
    @Test void sendsOnlyInActiveApplicationStatesWithActiveParticipants() {
        assertThat(MessageRules.canSend(ApplicationStatus.SUBMITTED,true,true)).isTrue();assertThat(MessageRules.canSend(ApplicationStatus.REVIEWING,true,true)).isTrue();
        for(var status:ApplicationStatus.values())if(status!=ApplicationStatus.SUBMITTED&&status!=ApplicationStatus.REVIEWING)assertThat(MessageRules.canSend(status,true,true)).isFalse();
        assertThat(MessageRules.canSend(ApplicationStatus.SUBMITTED,false,true)).isFalse();assertThat(MessageRules.canSend(ApplicationStatus.SUBMITTED,true,false)).isFalse();
    }
}
