package com.darklordempeor.jobsdb.infrastructure.email;

import com.darklordempeor.jobsdb.application.port.EmailPort;
import org.springframework.stereotype.Component;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.beans.factory.annotation.Value;

@Component
public class SmtpEmailAdapter implements EmailPort {
    private final JavaMailSender sender;
    private final String from;
    public SmtpEmailAdapter(JavaMailSender sender, @Value("${account.mail-from}") String from) { this.sender = sender; this.from = from; }
	@Override
	public void send(String to, String subject, String body) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from); message.setTo(to); message.setSubject(subject); message.setText(body);
        sender.send(message);
	}
}
