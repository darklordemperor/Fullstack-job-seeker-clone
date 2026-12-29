package com.darklordempeor.jobsdb.interfaces.rest;

import com.darklordempeor.jobsdb.application.usecase.auth.AuthUseCase;
import com.darklordempeor.jobsdb.domain.exception.UnauthorizedException;
import com.darklordempeor.jobsdb.domain.model.UserRole;
import com.darklordempeor.jobsdb.interfaces.dto.request.LoginRequest;
import com.darklordempeor.jobsdb.interfaces.dto.request.RefreshTokenRequest;
import com.darklordempeor.jobsdb.interfaces.dto.request.RegisterRequest;
import com.darklordempeor.jobsdb.interfaces.dto.response.ApiResponse;
import com.darklordempeor.jobsdb.interfaces.dto.response.AuthResponse;
import com.darklordempeor.jobsdb.interfaces.mapper.ApiCommandMapper;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.time.Duration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@io.swagger.v3.oas.annotations.security.SecurityRequirements
public class AuthController {
    public static final String REFRESH_COOKIE_NAME = "jobsdb_refresh_token";

    private final ApiCommandMapper commands;
    private final AuthUseCase auth;
    private final boolean cookieSecure;
    private final long refreshTokenDays;

    public AuthController(
            ApiCommandMapper commands,
            AuthUseCase auth,
            @Value("${jwt.cookie-secure:false}") boolean cookieSecure,
            @Value("${jwt.refresh-token-days:7}") long refreshTokenDays) {
        this.commands = commands;
        this.auth = auth;
        this.cookieSecure = cookieSecure;
        this.refreshTokenDays = refreshTokenDays;
    }

    @PostMapping("/register/job-seeker")
    public ApiResponse<AuthResponse> registerJobSeeker(
            @Valid @RequestBody RegisterRequest request,
            HttpServletResponse response) {
        AuthResponse body = commands.toResponse(auth.register(commands.toCommand(request), UserRole.ROLE_JOB_SEEKER));
        addRefreshCookie(response, body.refreshToken());
        return ApiResponse.success(body, "Job seeker registered");
    }

    @PostMapping("/register/employer")
    public ApiResponse<AuthResponse> registerEmployer(
            @Valid @RequestBody RegisterRequest request,
            HttpServletResponse response) {
        AuthResponse body = commands.toResponse(auth.register(commands.toCommand(request), UserRole.ROLE_EMPLOYER));
        addRefreshCookie(response, body.refreshToken());
        return ApiResponse.success(body, "Employer registered");
    }

    @PostMapping("/login")
    public ApiResponse<AuthResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletResponse response) {
        AuthResponse body = commands.toResponse(auth.login(commands.toCommand(request)));
        addRefreshCookie(response, body.refreshToken());
        return ApiResponse.success(body, "Logged in");
    }

    @PostMapping("/refresh-token")
    @io.swagger.v3.oas.annotations.Operation(summary = "Rotate a single-use refresh token", description = "Accepts the refresh token from the HttpOnly cookie or request body and returns a new access/refresh pair. Consumed, revoked, expired or access tokens return 401.")
    public ApiResponse<AuthResponse> refresh(
            @RequestBody(required = false) RefreshTokenRequest request,
            @CookieValue(name = REFRESH_COOKIE_NAME, required = false) String cookieToken,
            HttpServletResponse response) {
        AuthResponse body = commands.toResponse(auth.refresh(resolveRefreshToken(request, cookieToken)));
        addRefreshCookie(response, body.refreshToken());
        return ApiResponse.success(body, "Token refreshed");
    }

    @PostMapping("/logout")
    @io.swagger.v3.oas.annotations.Operation(summary = "Revoke the supplied refresh token", description = "Revokes the refresh token from the HttpOnly cookie or request body and clears the cookie.")
    public ApiResponse<Void> logout(
            @RequestBody(required = false) RefreshTokenRequest request,
            @CookieValue(name = REFRESH_COOKIE_NAME, required = false) String cookieToken,
            HttpServletResponse response) {
        clearRefreshCookie(response);
        auth.logout(resolveRefreshToken(request, cookieToken));
        return ApiResponse.success(null, "Signed out");
    }

    private String resolveRefreshToken(RefreshTokenRequest request, String cookieToken) {
        if (request != null && request.refreshToken() != null && !request.refreshToken().isBlank()) {
            return request.refreshToken();
        }
        if (cookieToken != null && !cookieToken.isBlank()) {
            return cookieToken;
        }
        throw new UnauthorizedException("Refresh token required");
    }

    private void addRefreshCookie(HttpServletResponse response, String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) {
            return;
        }
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE_NAME, refreshToken)
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite("Strict")
                .path("/api/auth")
                .maxAge(Duration.ofDays(refreshTokenDays))
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private void clearRefreshCookie(HttpServletResponse response) {
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE_NAME, "")
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite("Strict")
                .path("/api/auth")
                .maxAge(0)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }
}
