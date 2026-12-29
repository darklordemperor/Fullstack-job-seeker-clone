package com.darklordempeor.jobsdb.infrastructure.storage;

import com.darklordempeor.jobsdb.application.port.ObjectStoragePort;
import com.darklordempeor.jobsdb.domain.exception.DomainException;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(prefix = "storage.s3", name = "enabled", havingValue = "false", matchIfMissing = true)
public class LocalObjectStorageAdapter implements ObjectStoragePort {
    private final Path root;

    public LocalObjectStorageAdapter(@Value("${uploads.directory:uploads}") String uploadDirectory) {
        this.root = Path.of(uploadDirectory).resolve("objects").toAbsolutePath().normalize();
    }

    @Override
    public void put(String key, String contentType, byte[] bytes) {
        Path target = resolveSafe(key);
        try {
            Files.createDirectories(target.getParent());
            Files.write(target, bytes);
        } catch (IOException ex) {
            throw new DomainException("Failed to store object: " + key);
        }
    }

    @Override
    public Optional<StoredObject> get(String key) {
        Path target = resolveSafe(key);
        if (!Files.exists(target)) {
            return Optional.empty();
        }
        try {
            String detected = Files.probeContentType(target);
            return Optional.of(new StoredObject(key, detected == null ? "application/octet-stream" : detected, Files.readAllBytes(target)));
        } catch (IOException ex) {
            throw new DomainException("Failed to read object: " + key);
        }
    }

    @Override
    public void delete(String key) {
        Path target = resolveSafe(key);
        try {
            Files.deleteIfExists(target);
        } catch (IOException ex) {
            throw new DomainException("Failed to delete object: " + key);
        }
    }

    private Path resolveSafe(String key) {
        if (key == null || key.isBlank() || key.contains("..") || key.startsWith("/") || key.startsWith("\\")) {
            throw new DomainException("Invalid object storage key");
        }
        Path resolved = root.resolve(key).normalize();
        if (!resolved.startsWith(root)) {
            throw new DomainException("Invalid object storage key");
        }
        return resolved;
    }
}
