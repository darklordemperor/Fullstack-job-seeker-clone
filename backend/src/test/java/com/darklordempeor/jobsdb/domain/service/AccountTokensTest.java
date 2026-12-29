package com.darklordempeor.jobsdb.domain.service;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

class AccountTokensTest {
    @Test void generatesDistinctUrlSafeTokensAndStableHashes() {
        String first = AccountTokens.create(), second = AccountTokens.create();
        assertThat(first).matches("[A-Za-z0-9_-]{43}").isNotEqualTo(second);
        assertThat(AccountTokens.hash(first)).matches("[a-f0-9]{64}").isEqualTo(AccountTokens.hash(first));
        assertThat(AccountTokens.hash(second)).isNotEqualTo(AccountTokens.hash(first));
    }

    @Test void refusesToIssueHashesWhenTheRequiredCryptoProviderIsUnavailable() {
        try (var digest = mockStatic(MessageDigest.class)) {
            digest.when(() -> MessageDigest.getInstance("SHA-256")).thenThrow(new NoSuchAlgorithmException("Provider unavailable"));
            assertThatThrownBy(() -> AccountTokens.hash("a".repeat(43)))
                .isInstanceOf(IllegalStateException.class).hasCauseInstanceOf(NoSuchAlgorithmException.class);
        }
    }
}
