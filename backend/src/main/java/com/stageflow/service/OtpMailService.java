package com.stageflow.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
public class OtpMailService {
    /** Java mail sender used to deliver OTP messages. */
    private final JavaMailSender mailSender;
    /** Sender address configured for OTP messages. */
    private final String from;

    /**
     * Creates an OTP mail service.
     *
     * @param sender Java mail sender
     * @param configuredFrom configured sender address
     */
    public OtpMailService(final JavaMailSender sender,
            @Value("${app.mail.from}") final String configuredFrom) {
        this.mailSender = sender;
        this.from = configuredFrom;
    }

    /**
     * Sends an OTP code to a recipient.
     *
     * @param recipient recipient email address
     * @param code OTP code
     */
    @Async
    public void sendOtp(final String recipient, final String code) {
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
