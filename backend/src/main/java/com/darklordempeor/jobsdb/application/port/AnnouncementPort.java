package com.darklordempeor.jobsdb.application.port;

import com.darklordempeor.jobsdb.application.model.AnnouncementModels.AnnouncementView;
import java.util.List;
import java.util.UUID;

public interface AnnouncementPort {
    List<AnnouncementView> listActive();

    List<AnnouncementView> listAll();

    AnnouncementView create(UUID adminId, String title, String message, String severity);

    boolean deactivate(UUID id);
}
