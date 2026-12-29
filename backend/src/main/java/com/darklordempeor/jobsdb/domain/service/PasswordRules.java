package com.darklordempeor.jobsdb.domain.service;

import com.darklordempeor.jobsdb.domain.exception.DomainException;
import java.nio.charset.StandardCharsets;

public final class PasswordRules {
    private PasswordRules() {}

    public static void requireValid(String password) {
        if (password == null || password.length() < 8 || password.getBytes(StandardCharsets.UTF_8).length > 72)
            throw new DomainException("Password must contain at least 8 characters and at most 72 UTF-8 bytes");
    }
}
