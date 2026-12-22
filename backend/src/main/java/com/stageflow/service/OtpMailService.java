
package com.stageflow.service;

import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Service
public class OtpMailService {

    private static final Logger log =
            LoggerFactory.getLogger(OtpMailService.class);

    // Gmail de réception pour les tests uniquement
    private static final String TEST_RECIPIENT =
            "eyabalti297@gmail.com";

    private final JavaMailSender mailSender;
    private final String provider;
    private final String smtpFrom;
    private final String apiKey;
    private final String fromEmail;
    private final String fromName;

    private final RestClient restClient = RestClient.create();

    public OtpMailService(
            JavaMailSender mailSender,
            @Value("${app.mail.provider:smtp}") String provider,
            @Value("${app.mail.from}") String smtpFrom,
            @Value("${app.mail.api-key:}") String apiKey,
            @Value("${app.mail.from-email:}") String fromEmail,
            @Value("${app.mail.from-name:StageFlow}") String fromName) {

        this.mailSender = mailSender;
        this.provider = provider;
        this.smtpFrom = smtpFrom;
        this.apiKey = apiKey;
        this.fromEmail = fromEmail;
        this.fromName = fromName;
    }

    /**
     * Envoie un code OTP par SMTP ou par API Brevo.
     */
    public void sendOtp(String recipient, String code) {

        if (recipient == null || recipient.isBlank()) {
            throw new IllegalArgumentException(
                    "L'adresse email est obligatoire.");
        }

        if (code == null || code.isBlank()) {
            throw new IllegalArgumentException(
                    "Le code OTP est obligatoire.");
        }

        // MODE TEST : redirection de tous les OTP vers Gmail
        recipient = TEST_RECIPIENT;

        String subject =
                "Votre code de verification StageFlow";

        String content =
                "Bonjour,\n\n"
                + "Votre code de verification StageFlow est : "
                + code + "\n\n"
                + "Ce code expire dans 5 minutes.\n\n"
                + "Si vous n'avez pas demande ce code, "
                + "ignorez cet email.\n\n"
                + "Equipe StageFlow";

        try {

            if ("smtp".equalsIgnoreCase(provider)) {

                sendWithSmtp(recipient, subject, content);

            } else if ("brevo".equalsIgnoreCase(provider)) {

                sendWithBrevo(recipient, subject, content);

            } else {

                throw new IllegalStateException(
                        "Fournisseur email inconnu : " + provider);
            }

            log.info("Demande d'envoi OTP acceptee.");

        } catch (RestClientException
                | org.springframework.mail.MailException exception) {

            log.error("Erreur pendant l'envoi OTP.", exception);

            throw new IllegalStateException(
                    "Impossible d'envoyer le code OTP par email.",
                    exception);
        }
    }

    /**
     * Envoi avec Ethereal SMTP en local.
     */
    private void sendWithSmtp(
            String recipient,
            String subject,
            String content) {

        SimpleMailMessage message = new SimpleMailMessage();

        message.setFrom(smtpFrom);
        message.setTo(recipient);
        message.setSubject(subject);
        message.setText(content);

        mailSender.send(message);
    }

    /**
     * Envoi avec Brevo API HTTPS sur Render.
     */
    private void sendWithBrevo(
            String recipient,
            String subject,
            String content) {

        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException(
                    "BREVO_API_KEY est manquante.");
        }

        if (fromEmail == null || fromEmail.isBlank()) {
            throw new IllegalStateException(
                    "MAIL_FROM_EMAIL est manquante.");
        }

        Map<String, Object> sender = Map.of(
                "name", fromName,
                "email", fromEmail
        );

        Map<String, Object> receiver = Map.of(
                "email", recipient
        );

        Map<String, Object> payload = Map.of(
                "sender", sender,
                "to", List.of(receiver),
                "subject", subject,
                "textContent", content
        );

        restClient.post()
                .uri("https://api.brevo.com/v3/smtp/email")
                .header("api-key", apiKey)
                .header("accept", "application/json")
                .contentType(MediaType.APPLICATION_JSON)
                .body(payload)
                .retrieve()
                .toBodilessEntity();
    }
}
