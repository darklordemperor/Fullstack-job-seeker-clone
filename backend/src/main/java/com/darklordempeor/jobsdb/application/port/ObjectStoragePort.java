package com.darklordempeor.jobsdb.application.port;

import java.util.Optional;

public interface ObjectStoragePort {
    record StoredObject(String key, String contentType, byte[] bytes) {}

    void put(String key, String contentType, byte[] bytes);

    Optional<StoredObject> get(String key);

    void delete(String key);
}
