package com.darklordempeor.jobsdb.infrastructure.email;

import com.darklordempeor.jobsdb.application.port.EmailPort;
import com.darklordempeor.jobsdb.application.port.MailOutboxPort;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class MailDispatcher {
    private final MailOutboxPort outbox;
    private final EmailPort email;
    private final boolean enabled;
    public MailDispatcher(MailOutboxPort outbox, EmailPort email, @Value("${account.mail-enabled:false}") boolean enabled) {
        this.outbox = outbox; this.email = email; this.enabled = enabled;
    }
    @Scheduled(fixedDelayString = "${account.mail-poll-ms:5000}")
    public void dispatch() {
        outbox.expire();
        if (!enabled) return;
        // One lease at a time keeps each delivery inside its bounded SMTP timeouts.
        for (int i = 0; i < 20; i++) {
            var batch = outbox.claim(1); if (batch.isEmpty()) return;
            var mail = batch.getFirst();
            try { email.send(mail.recipient(),mail.subject(),mail.body()); outbox.delivered(mail.id(),mail.leaseId()); }
            catch (RuntimeException ex) { outbox.failed(mail.id(),mail.leaseId()); }
        }
    }
}
