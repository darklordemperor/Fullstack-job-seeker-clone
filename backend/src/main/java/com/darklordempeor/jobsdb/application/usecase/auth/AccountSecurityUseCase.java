package com.darklordempeor.jobsdb.application.usecase.auth;

import com.darklordempeor.jobsdb.application.model.AccountModels.*;
import com.darklordempeor.jobsdb.application.port.AccountSecurityPort;
import com.darklordempeor.jobsdb.application.port.PasswordHashPort;
import com.darklordempeor.jobsdb.domain.repository.UserRepository;
import com.darklordempeor.jobsdb.domain.model.User;
import com.darklordempeor.jobsdb.domain.service.AccountTokens;
import com.darklordempeor.jobsdb.domain.exception.DomainException;
import java.net.URI;
import java.time.Instant;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class AccountSecurityUseCase {
    private final AccountSecurityPort accounts;
    private final UserRepository users;
    private final PasswordHashPort passwords;
    private final String publicUrl;
    public AccountSecurityUseCase(AccountSecurityPort accounts, UserRepository users, PasswordHashPort passwords,
                                 @Value("${account.public-url}") String publicUrl) {
        URI origin = URI.create(publicUrl);
        if (origin.getHost() == null || origin.getUserInfo() != null || origin.getQuery() != null || origin.getFragment() != null
            || !(origin.getPath().isEmpty() || origin.getPath().equals("/"))
            || (!"https".equals(origin.getScheme()) && !("http".equals(origin.getScheme()) && java.util.Set.of("localhost","127.0.0.1","[::1]").contains(origin.getHost()))))
            throw new IllegalArgumentException("PUBLIC_APP_URL must be HTTPS or loopback HTTP");
        this.accounts=accounts; this.users=users; this.passwords=passwords; this.publicUrl=publicUrl.replaceAll("/+$", "");
    }
    public Status status(UUID userId) { return accounts.status(userId); }
    public boolean requestVerification(UUID id) { return issue(id,Purpose.VERIFY_EMAIL,24*60*60); }
    public void requestReset(String email) {
        users.findByEmail(email.trim()).filter(user -> !user.banned()).ifPresent(user -> issue(user.id(),Purpose.RESET_PASSWORD,30*60));
    }
    private boolean issue(UUID id, Purpose purpose, int seconds) {
        String raw=AccountTokens.create();
        String route=purpose==Purpose.VERIFY_EMAIL?"verify-email":"reset-password";
        String subject=purpose==Purpose.VERIFY_EMAIL?"Verify your JobsDB email":"Reset your JobsDB password";
        String body=subject+"\n\n"+publicUrl+"/auth/"+route+"#token="+raw+"\n\nThis link expires and can be used only once. If you did not request it, ignore this email.";
        return accounts.issue(id,purpose,AccountTokens.hash(raw),Instant.now().plusSeconds(seconds),subject,body);
    }
    public void verify(String raw) {
        var action=accounts.consume(AccountTokens.hash(raw),Purpose.VERIFY_EMAIL);
        accounts.verifyEmail(action.userId());
    }
    public void reset(String raw,String password) {
        validatePassword(password);
        var action=accounts.consume(AccountTokens.hash(raw),Purpose.RESET_PASSWORD);
        savePassword(accounts.lockUser(action.userId()),password);
    }
    public void change(UUID id,String current,String replacement) {
        validatePassword(replacement);
        var user=accounts.lockUser(id);
        if (!passwords.matches(current,user.passwordHash())) throw new DomainException("Current password is incorrect");
        savePassword(user,replacement);
    }
    public void revokeAllSessions(UUID id) {
        var user=accounts.lockUser(id);
        if (user.banned()) throw new DomainException("Account unavailable");
        accounts.revokeSessions(user.id());
    }
    private void savePassword(User user,String password) {
        if (user.banned()) throw new DomainException("Account unavailable");
        users.save(new User(user.id(),user.email(),passwords.encode(password),user.role(),user.banned(),user.createdAt()));
        accounts.revokeSessions(user.id());
    }
    private void validatePassword(String password) {
        com.darklordempeor.jobsdb.domain.service.PasswordRules.requireValid(password);
    }
}
