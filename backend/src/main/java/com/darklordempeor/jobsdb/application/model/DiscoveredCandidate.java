package com.darklordempeor.jobsdb.application.model;

import java.util.List;
import java.util.UUID;

public record DiscoveredCandidate(UUID id, String displayName, String location, String summary, List<String> skills) {}
