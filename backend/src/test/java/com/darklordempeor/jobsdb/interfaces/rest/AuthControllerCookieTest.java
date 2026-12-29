package com.darklordempeor.jobsdb.interfaces.rest;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.darklordempeor.jobsdb.application.model.AuthTokens;
import com.darklordempeor.jobsdb.application.usecase.auth.AuthUseCase;
import com.darklordempeor.jobsdb.domain.exception.UnauthorizedException;
import com.darklordempeor.jobsdb.interfaces.dto.request.LoginRequest;
import com.darklordempeor.jobsdb.interfaces.dto.response.AuthResponse;
import com.darklordempeor.jobsdb.interfaces.mapper.ApiCommandMapper;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockHttpServletResponse;

class AuthControllerCookieTest {
    @Test
    void setsHttpOnlyCookieOnLoginAndRefreshesOrLogsOutFromCookie() {
        ApiCommandMapper mapper = mock(ApiCommandMapper.class);
        AuthUseCase auth = mock(AuthUseCase.class);
        AuthController controller = new AuthController(mapper, auth, true, 7);

        AuthTokens result = new AuthTokens("access-1", "refresh-1", "Bearer");
        when(auth.login(any())).thenReturn(result);
        when(auth.refresh("refresh-1")).thenReturn(new AuthTokens("access-2", "refresh-2", "Bearer"));
        when(mapper.toResponse(any(AuthTokens.class))).thenAnswer(inv -> {
            AuthTokens r = inv.getArgument(0);
            return new AuthResponse(r.accessToken(), r.refreshToken(), r.tokenType());
        });

        MockHttpServletResponse loginRes = new MockHttpServletResponse();
        controller.login(new LoginRequest("user@example.com", "password123"), loginRes);
        String setCookie = loginRes.getHeader(HttpHeaders.SET_COOKIE);
        assertTrue(setCookie != null && setCookie.contains("jobsdb_refresh_token=refresh-1"));
        assertTrue(setCookie.contains("HttpOnly"));
        assertTrue(setCookie.contains("Secure"));
        assertTrue(setCookie.contains("SameSite=Strict"));

        MockHttpServletResponse refreshRes = new MockHttpServletResponse();
        var refreshed = controller.refresh(null, "refresh-1", refreshRes);
        assertEquals("access-2", refreshed.data().accessToken());
        assertTrue(refreshRes.getHeader(HttpHeaders.SET_COOKIE).contains("jobsdb_refresh_token=refresh-2"));

        MockHttpServletResponse logoutRes = new MockHttpServletResponse();
        controller.logout(null, "refresh-2", logoutRes);
        verify(auth).logout("refresh-2");
        assertTrue(logoutRes.getHeader(HttpHeaders.SET_COOKIE).contains("Max-Age=0"));

        assertThrows(UnauthorizedException.class, () -> controller.refresh(null, null, new MockHttpServletResponse()));
    }
}
