package com.darklordempeor.jobsdb.domain.service;

import org.junit.jupiter.api.Test;
import com.darklordempeor.jobsdb.domain.exception.DomainException;
import static org.assertj.core.api.Assertions.*;

class PasswordRulesTest {
    @Test void permitsEightCharactersThrough72Utf8Bytes() {
        for (String value : new String[]{"password", "a".repeat(72), "ก".repeat(24)})
            assertThatCode(() -> PasswordRules.requireValid(value)).doesNotThrowAnyException();
    }
    @Test void rejectsMissingShortOrOversizedPasswords() {
        for (String value : new String[]{null, "short", "a".repeat(73), "ก".repeat(25)})
            assertThatThrownBy(() -> PasswordRules.requireValid(value)).isInstanceOf(DomainException.class);
    }
}
