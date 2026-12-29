package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.model.AdminMetricsModels.PlatformOverview;
import com.darklordempeor.jobsdb.application.usecase.admin.AdminMetricsUseCase;
import com.darklordempeor.jobsdb.interfaces.dto.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/metrics")
@Tag(name = "Admin Metrics", description = "Platform health and operational metrics for administrators")
@io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearer-jwt")
public class AdminMetricsController {
    private final AdminMetricsUseCase useCase;

    public AdminMetricsController(AdminMetricsUseCase useCase) {
        this.useCase = useCase;
    }

    @GetMapping("/overview")
    @Operation(summary = "Get platform operational overview metrics")
    public ApiResponse<PlatformOverview> overview() {
        return ApiResponse.success(useCase.overview(), "Platform metrics loaded");
    }
}
