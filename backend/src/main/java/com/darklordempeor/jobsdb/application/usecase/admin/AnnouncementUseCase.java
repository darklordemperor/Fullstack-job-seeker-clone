package com.darklordempeor.jobsdb.application.usecase.admin;

import com.darklordempeor.jobsdb.application.model.AnnouncementModels.AnnouncementView;
import com.darklordempeor.jobsdb.application.port.AnnouncementPort;
import com.darklordempeor.jobsdb.application.port.AuditPort;
import com.darklordempeor.jobsdb.domain.exception.ResourceNotFoundException;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AnnouncementUseCase {
    private static final Set<String> ALLOWED_SEVERITIES = Set.of("INFO", "WARNING", "MAINTENANCE");

    private final AnnouncementPort port;
    private final AuditPort audit;

    public AnnouncementUseCase(AnnouncementPort port, AuditPort audit) {
        this.port = port;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public List<AnnouncementView> listActive() {
        return port.listActive();
    }

    @Transactional(readOnly = true)
    public List<AnnouncementView> listAll() {
        return port.listAll();
    }

    @Transactional
    public AnnouncementView create(UUID adminId, String rawTitle, String rawMessage, String rawSeverity) {
        String title = normalize(rawTitle, 120);
        String message = normalize(rawMessage, 500);
        if (title == null || message == null) {
            throw new IllegalArgumentException("Title and message are required");
        }
        String severity = (rawSeverity == null || rawSeverity.isBlank())
                ? "INFO"
                : rawSeverity.trim().toUpperCase(Locale.ROOT);
        if (!ALLOWED_SEVERITIES.contains(severity)) {
            throw new IllegalArgumentException("Invalid announcement severity");
        }
        AnnouncementView created = port.create(adminId, title, message, severity);
        audit.audit(adminId, "CREATE_ANNOUNCEMENT", "ANNOUNCEMENT", created.id(), severity + ": " + title);
        return created;
    }

    @Transactional
    public void deactivate(UUID adminId, UUID id) {
        if (!port.deactivate(id)) {
            throw new ResourceNotFoundException("Active announcement not found");
        }
        audit.audit(adminId, "DEACTIVATE_ANNOUNCEMENT", "ANNOUNCEMENT", id, "deactivated");
    }

    private String normalize(String raw, int maxLen) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String trimmed = raw.trim();
        return trimmed.length() > maxLen ? trimmed.substring(0, maxLen) : trimmed;
    }
}
