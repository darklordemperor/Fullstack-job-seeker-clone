package com.darklordempeor.jobsdb.infrastructure.storage;

import com.darklordempeor.jobsdb.application.port.ObjectStoragePort;
import com.darklordempeor.jobsdb.domain.exception.DomainException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@EnableConfigurationProperties(ObjectStorageProperties.class)
@ConditionalOnProperty(prefix = "storage.s3", name = "enabled", havingValue = "true")
public class S3ObjectStorageAdapter implements ObjectStoragePort {
    private final ObjectStorageProperties props;
    private final HttpClient client;

    public S3ObjectStorageAdapter(ObjectStorageProperties props) {
        this.props = props;
        this.client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    }

    @Override
    public void put(String key, String contentType, byte[] bytes) {
        URI target = objectUri(key);
        S3SigV4Signer.SignedHeaders signed = S3SigV4Signer.sign(
                "PUT", target.getRawPath(), hostHeader(target), props.region(), props.accessKey(), props.secretKey(), bytes, Instant.now());
        HttpRequest req = HttpRequest.newBuilder(target)
                .timeout(Duration.ofSeconds(15))
                .header("Content-Type", contentType == null ? "application/octet-stream" : contentType)
                .header("x-amz-date", signed.amzDate())
                .header("x-amz-content-sha256", signed.payloadHash())
                .header("Authorization", signed.authorization())
                .PUT(HttpRequest.BodyPublishers.ofByteArray(bytes))
                .build();
        try {
            HttpResponse<Void> res = client.send(req, HttpResponse.BodyHandlers.discarding());
            if (res.statusCode() < 200 || res.statusCode() >= 300) {
                throw new DomainException("S3 put failed with HTTP " + res.statusCode());
            }
        } catch (DomainException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new DomainException("S3 put failed: " + ex.getMessage());
        }
    }

    @Override
    public Optional<StoredObject> get(String key) {
        URI target = objectUri(key);
        S3SigV4Signer.SignedHeaders signed = S3SigV4Signer.sign(
                "GET", target.getRawPath(), hostHeader(target), props.region(), props.accessKey(), props.secretKey(), new byte[0], Instant.now());
        HttpRequest req = HttpRequest.newBuilder(target)
                .timeout(Duration.ofSeconds(15))
                .header("x-amz-date", signed.amzDate())
                .header("x-amz-content-sha256", signed.payloadHash())
                .header("Authorization", signed.authorization())
                .GET()
                .build();
        try {
            HttpResponse<byte[]> res = client.send(req, HttpResponse.BodyHandlers.ofByteArray());
            if (res.statusCode() == 404) {
                return Optional.empty();
            }
            if (res.statusCode() < 200 || res.statusCode() >= 300) {
                throw new DomainException("S3 get failed with HTTP " + res.statusCode());
            }
            String ct = res.headers().firstValue("Content-Type").orElse("application/octet-stream");
            return Optional.of(new StoredObject(key, ct, res.body()));
        } catch (DomainException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new DomainException("S3 get failed: " + ex.getMessage());
        }
    }

    @Override
    public void delete(String key) {
        URI target = objectUri(key);
        S3SigV4Signer.SignedHeaders signed = S3SigV4Signer.sign(
                "DELETE", target.getRawPath(), hostHeader(target), props.region(), props.accessKey(), props.secretKey(), new byte[0], Instant.now());
        HttpRequest req = HttpRequest.newBuilder(target)
                .timeout(Duration.ofSeconds(15))
                .header("x-amz-date", signed.amzDate())
                .header("x-amz-content-sha256", signed.payloadHash())
                .header("Authorization", signed.authorization())
                .DELETE()
                .build();
        try {
            HttpResponse<Void> res = client.send(req, HttpResponse.BodyHandlers.discarding());
            if (res.statusCode() != 404 && (res.statusCode() < 200 || res.statusCode() >= 300)) {
                throw new DomainException("S3 delete failed with HTTP " + res.statusCode());
            }
        } catch (DomainException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new DomainException("S3 delete failed: " + ex.getMessage());
        }
    }

    private URI objectUri(String key) {
        if (key == null || key.isBlank() || key.contains("..")) {
            throw new DomainException("Invalid object storage key");
        }
        String base = props.endpoint().endsWith("/") ? props.endpoint().substring(0, props.endpoint().length() - 1) : props.endpoint();
        String cleanKey = key.startsWith("/") ? key.substring(1) : key;
        return URI.create(base + "/" + props.bucket() + "/" + cleanKey);
    }

    private String hostHeader(URI uri) {
        return uri.getPort() > 0 ? uri.getHost() + ":" + uri.getPort() : uri.getHost();
    }
}
