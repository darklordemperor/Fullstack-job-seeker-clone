package com.darklordempeor.jobsdb.interfaces.dto.request;

import jakarta.validation.constraints.Size;

public record OfferResponseRequest(
        boolean accept,
        @Size(max = 1000) String note) {
}
