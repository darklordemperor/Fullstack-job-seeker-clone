package com.darklordempeor.jobsdb.application.usecase.auth;

import com.darklordempeor.jobsdb.application.model.AccountModels.*;
import com.darklordempeor.jobsdb.application.port.*;
import com.darklordempeor.jobsdb.domain.model.*;
import com.darklordempeor.jobsdb.domain.repository.UserRepository;
import com.darklordempeor.jobsdb.domain.exception.DomainException;
import java.time.Instant;
import java.util.*;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

class AccountSecurityUseCaseTest {
    private final AccountSecurityPort accounts=mock(AccountSecurityPort.class);
    private final UserRepository users=mock(UserRepository.class);
    private final PasswordHashPort passwords=mock(PasswordHashPort.class);
    private final AccountSecurityUseCase useCase=new AccountSecurityUseCase(accounts,users,passwords,"https://jobs.example.com/");
    private final User user=new User(UUID.randomUUID(),"person@example.com","old-hash",UserRole.ROLE_JOB_SEEKER,false,Instant.now());
    private final String token="a".repeat(43);
    @Test void refusesUnsafeOriginsAndSupportsHttpsAndLoopbackOnly(){
        for(String url:List.of("http://example.com","ftp://example.com","https://person:pass@example.com","https://example.com/?q=x","https://example.com/#x","https://example.com/subpath","/relative"))
            assertThatThrownBy(()->new AccountSecurityUseCase(accounts,users,passwords,url)).isInstanceOf(IllegalArgumentException.class);
        for(String url:List.of("http://localhost:4200","http://127.0.0.1:4200","http://[::1]:4200","https://example.com"))
            assertThat(new AccountSecurityUseCase(accounts,users,passwords,url)).isNotNull();
    }
    @Test void issuesHashedPurposeBoundLinksAndDelegatesStatus(){
        when(accounts.issue(eq(user.id()),eq(Purpose.VERIFY_EMAIL),anyString(),any(),anyString(),anyString())).thenReturn(true);
        assertThat(useCase.requestVerification(user.id())).isTrue();
        verify(accounts).issue(eq(user.id()),eq(Purpose.VERIFY_EMAIL),argThat(hash->hash.length()==64),any(),eq("Verify your JobsDB email"),argThat(body->body.contains("https://jobs.example.com/auth/verify-email#token=")));
        when(accounts.status(user.id())).thenReturn(new Status(user.email(),false,"QUEUED"));assertThat(useCase.status(user.id()).deliveryState()).isEqualTo("QUEUED");
        when(users.findByEmail(user.email())).thenReturn(Optional.of(user));useCase.requestReset("  "+user.email()+"  ");
        verify(accounts).issue(eq(user.id()),eq(Purpose.RESET_PASSWORD),anyString(),any(),eq("Reset your JobsDB password"),argThat(body->body.contains("/auth/reset-password#token=")));
    }
    @Test void unknownAndBannedRecoveryAccountsNeverIssueLinks(){
        when(users.findByEmail("missing@example.com")).thenReturn(Optional.empty());useCase.requestReset("missing@example.com");
        when(users.findByEmail(user.email())).thenReturn(Optional.of(new User(user.id(),user.email(),user.passwordHash(),user.role(),true,user.createdAt())));useCase.requestReset(user.email());
        verifyNoInteractions(accounts);
    }
    @Test void consumesVerificationAndRejectsMalformedTokens(){
        when(accounts.consume(anyString(),eq(Purpose.VERIFY_EMAIL))).thenReturn(new Action(user.id(),Purpose.VERIFY_EMAIL,Instant.now().plusSeconds(60)));
        useCase.verify(token);verify(accounts).verifyEmail(user.id());
        for(String value:List.of("short","+".repeat(43)))assertThatThrownBy(()->useCase.verify(value)).isInstanceOf(DomainException.class);
        assertThatThrownBy(()->useCase.verify(null)).isInstanceOf(DomainException.class);
    }
    @Test void resetAndChangeUpdateTheHashAndRevokeEverySession(){
        when(accounts.consume(anyString(),eq(Purpose.RESET_PASSWORD))).thenReturn(new Action(user.id(),Purpose.RESET_PASSWORD,Instant.now().plusSeconds(60)));
        when(accounts.lockUser(user.id())).thenReturn(user);when(passwords.encode("Replacement123!")).thenReturn("new-hash");
        useCase.reset(token,"Replacement123!");
        verify(users).save(new User(user.id(),user.email(),"new-hash",user.role(),false,user.createdAt()));verify(accounts).revokeSessions(user.id());
        when(passwords.matches("original",user.passwordHash())).thenReturn(true);useCase.change(user.id(),"original","Replacement123!");verify(accounts,times(2)).revokeSessions(user.id());
    }
    @Test void rejectsInvalidPasswordsIncorrectCurrentPasswordAndBannedAccounts(){
        for(String value:List.of("short","a".repeat(101)))assertThatThrownBy(()->useCase.reset(token,value)).isInstanceOf(DomainException.class);
        assertThatThrownBy(()->useCase.reset(token,null)).isInstanceOf(DomainException.class);
        when(accounts.lockUser(user.id())).thenReturn(user);assertThatThrownBy(()->useCase.change(user.id(),"wrong","Replacement123!")).hasMessage("Current password is incorrect");
        var banned=new User(user.id(),user.email(),user.passwordHash(),user.role(),true,user.createdAt());
        when(accounts.lockUser(user.id())).thenReturn(banned);when(passwords.matches("original",banned.passwordHash())).thenReturn(true);
        assertThatThrownBy(()->useCase.change(user.id(),"original","Replacement123!")).hasMessage("Account unavailable");verify(users,never()).save(any());
    }
    @Test void refusesPasswordsOverBcryptByteLimitBeforeConsumingTheResetLink(){
        for(String password:List.of("a".repeat(73),"ก".repeat(25)))
            assertThatThrownBy(()->useCase.reset(token,password)).isInstanceOf(DomainException.class).hasMessageContaining("72");
        verifyNoInteractions(accounts,passwords,users);
    }
    @Test void revokesAllSessionsForActiveUserAndRejectsBannedUser(){
        when(accounts.lockUser(user.id())).thenReturn(user);
        useCase.revokeAllSessions(user.id());
        verify(accounts).revokeSessions(user.id());

        var banned=new User(user.id(),user.email(),user.passwordHash(),user.role(),true,user.createdAt());
        when(accounts.lockUser(user.id())).thenReturn(banned);
        assertThatThrownBy(()->useCase.revokeAllSessions(user.id())).isInstanceOf(DomainException.class).hasMessage("Account unavailable");
    }
}
