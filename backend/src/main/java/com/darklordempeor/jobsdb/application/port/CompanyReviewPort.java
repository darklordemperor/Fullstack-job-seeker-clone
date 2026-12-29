package com.darklordempeor.jobsdb.application.port;

import com.darklordempeor.jobsdb.application.model.CompanyReviewModels.CompanyReviewItem;
import com.darklordempeor.jobsdb.application.model.CompanyReviewModels.CompanyReviewsSummary;
import java.util.UUID;

public interface CompanyReviewPort {
    boolean companyExists(UUID employerId);

    CompanyReviewsSummary summary(UUID employerId, UUID viewerId);

    CompanyReviewItem upsert(UUID employerId, UUID reviewerId, int rating, String title, String pros, String cons);

    boolean deleteOwn(UUID employerId, UUID reviewerId);
}
