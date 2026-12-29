package com.darklordempeor.jobsdb.infrastructure.email;

import com.darklordempeor.jobsdb.application.model.AccountModels.Mail;
import com.darklordempeor.jobsdb.application.port.*;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

class MailDispatcherTest {
    @Test void disabledDeliveryStillExpiresPrivateBodies(){
        var outbox=mock(MailOutboxPort.class);var email=mock(EmailPort.class);new MailDispatcher(outbox,email,false).dispatch();
        verify(outbox).expire();verify(outbox,never()).claim(anyInt());verifyNoInteractions(email);
    }
    @Test void sendsAndAcknowledgesOnlyItsLeaseAndRetriesFailures(){
        var outbox=mock(MailOutboxPort.class);var email=mock(EmailPort.class);
        var first=new Mail(UUID.randomUUID(),UUID.randomUUID(),"person@example.com","Verify","private link",1);
        var second=new Mail(UUID.randomUUID(),UUID.randomUUID(),"other@example.com","Verify","private link",1);
        when(outbox.claim(1)).thenReturn(List.of(first),List.of(second),List.of());
        doThrow(new IllegalStateException("SMTP unavailable")).when(email).send(second.recipient(),second.subject(),second.body());
        new MailDispatcher(outbox,email,true).dispatch();
        verify(outbox).delivered(first.id(),first.leaseId());verify(outbox).failed(second.id(),second.leaseId());
    }
    @Test void smtpAdapterUsesConfiguredSenderAndActualMailTransport(){
        var sender=mock(JavaMailSender.class);new SmtpEmailAdapter(sender,"notifications@example.com").send("person@example.com","Verify","link");
        verify(sender).send(argThat((SimpleMailMessage message)->Arrays.equals(message.getTo(),new String[]{"person@example.com"})&&"notifications@example.com".equals(message.getFrom())&&"link".equals(message.getText())));
    }
}
