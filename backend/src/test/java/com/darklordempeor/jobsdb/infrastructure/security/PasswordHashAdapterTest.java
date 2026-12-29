package com.darklordempeor.jobsdb.infrastructure.security;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import static org.assertj.core.api.Assertions.*;

class PasswordHashAdapterTest {
    private final PasswordHashAdapter adapter = new PasswordHashAdapter(new BCryptPasswordEncoder());

    @Test void bcryptAccepts72BytesAndRefusesLongerUtf8Passwords() {
        String boundary = "ก".repeat(24);
        assertThat(adapter.matches(boundary, adapter.encode(boundary))).isTrue();
        assertThatThrownBy(() -> adapter.encode(boundary + "ก")).isInstanceOf(IllegalArgumentException.class);
    }
}
