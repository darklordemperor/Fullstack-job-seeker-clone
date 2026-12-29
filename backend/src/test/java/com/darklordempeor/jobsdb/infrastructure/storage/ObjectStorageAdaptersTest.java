package com.darklordempeor.jobsdb.infrastructure.storage;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.darklordempeor.jobsdb.domain.exception.DomainException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class ObjectStorageAdaptersTest {
    @Test
    void localAdapterStoresReadsDeletesAndRejectsPathTraversal(@TempDir Path tempDir) {
        LocalObjectStorageAdapter adapter = new LocalObjectStorageAdapter(tempDir.toString());
        byte[] payload = "pdf-bytes".getBytes(StandardCharsets.UTF_8);

        adapter.put("resumes/user-1/cv.pdf", "application/pdf", payload);
        var fetched = adapter.get("resumes/user-1/cv.pdf");
        assertTrue(fetched.isPresent());
        assertArrayEquals(payload, fetched.get().bytes());

        adapter.delete("resumes/user-1/cv.pdf");
        assertTrue(adapter.get("resumes/user-1/cv.pdf").isEmpty());

        assertThrows(DomainException.class, () -> adapter.put("../escape.txt", "text/plain", payload));
    }

    @Test
    void s3SignerProducesDeterministicAws4Signature() {
        var signed = S3SigV4Signer.sign(
                "PUT",
                "/jobsdb/resumes/test.pdf",
                "minio:9000",
                "us-east-1",
                "minioadmin",
                "minioadmin",
                "hello".getBytes(StandardCharsets.UTF_8),
                Instant.parse("2026-12-29T00:00:00Z"));
        assertEquals("20261229T000000Z", signed.amzDate());
        assertTrue(signed.authorization().startsWith("AWS4-HMAC-SHA256 Credential=minioadmin/20261229/us-east-1/s3/aws4_request"));
        assertTrue(signed.authorization().contains("Signature="));
    }

    @Test
    void profileImageAdapterReplicatesAvatarToObjectStorageWhenEnabled(@TempDir Path tempDir) throws Exception {
        LocalObjectStorageAdapter objectStorage = new LocalObjectStorageAdapter(tempDir.toString());
        LocalProfileImageAdapter avatarAdapter = new LocalProfileImageAdapter(tempDir.toString(), objectStorage, true);
        java.awt.image.BufferedImage img = new java.awt.image.BufferedImage(16, 16, java.awt.image.BufferedImage.TYPE_INT_ARGB);
        java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
        javax.imageio.ImageIO.write(img, "png", out);

        String url = avatarAdapter.store(java.util.UUID.randomUUID(), "avatar.png", "image/png", out.toByteArray());
        String key = url.replaceFirst("^/uploads/", "");
        assertTrue(objectStorage.get(key).isPresent());
    }
}
