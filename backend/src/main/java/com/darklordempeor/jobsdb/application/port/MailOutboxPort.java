package com.darklordempeor.jobsdb.application.port;

import com.darklordempeor.jobsdb.application.model.AccountModels.Mail;
import java.util.List;
import java.util.UUID;

public interface MailOutboxPort {
    void expire();
    List<Mail> claim(int limit);
    void delivered(UUID id, UUID leaseId);
    void failed(UUID id, UUID leaseId);
}
