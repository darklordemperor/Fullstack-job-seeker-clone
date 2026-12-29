package com.darklordempeor.jobsdb.interfaces.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record CreateOfferRequest(
        @NotNull @DecimalMin("0.01") BigDecimal salaryAmount,
        @NotBlank @Size(min = 3, max = 8) String currency,
        @NotNull LocalDate startDate,
        @NotNull Instant expiresAt,
        @Size(max = 4000) String terms) {
}
