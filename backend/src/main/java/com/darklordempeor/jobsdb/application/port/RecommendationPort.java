package com.darklordempeor.jobsdb.application.port;

import com.darklordempeor.jobsdb.application.model.RecommendationModels.*;
import com.darklordempeor.jobsdb.application.model.HiringModels.Page;
import com.darklordempeor.jobsdb.domain.model.RecommendationProfile;
import java.util.UUID;

public interface RecommendationPort {
    Preference preference(UUID user);
    Page<Match> recommend(UUID user, RecommendationProfile profile, int page, int size);
}
