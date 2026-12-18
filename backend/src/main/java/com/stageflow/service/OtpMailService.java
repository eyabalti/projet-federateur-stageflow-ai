package com.stageflow.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
public class OtpMailService {
    private final JavaMailSender mailSender;
    private final String from;

    public OtpMailService(JavaMailSender mailSender, @Value("${app.mail.from}") String from) {
        this.mailSender = mailSender;
        this.from = from;
    }

    @Async
    public void sendOtp(String recipient, String code) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(recipient);
        message.setSubject("Votre code de verification StageFlow");
        message.setText(
                "Votre code de verification est : " + code + "\n\n"
                        + "Ce code expire dans 5 minutes."
        );

        try {
            mailSender.send(message);
        } catch (MailException exception) {
            throw new IllegalStateException("Impossible d'envoyer le code OTP par e-mail.", exception);
        }
    }
}
