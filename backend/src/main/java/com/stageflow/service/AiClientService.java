package com.stageflow.service;

import java.net.URI;
import java.net.SocketTimeoutException;
import java.net.http.HttpTimeoutException;
import java.nio.file.Path;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.StreamSupport;

import com.stageflow.dto.AiPredictRequest;
import com.stageflow.dto.AiPredictResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.MultipartBodyBuilder;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.stereotype.Service;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Service
public class AiClientService {

    private static final Logger LOGGER = LoggerFactory.getLogger(AiClientService.class);
    private static final Set<String> DEMO_CV_IDS = Set.of(
        "cv-yassine-ben-ali",
        "cv-mariem-jlassi",
        "cv-omar-trabelsi",
        "cv-ines-mansouri",
        "cv-karim-dridi",
        "cv-nour-ben-youssef"
    );

    private final RestClient aiRestClient;
    private final ObjectMapper objectMapper;

    public AiClientService(RestClient aiRestClient, ObjectMapper objectMapper) {
        this.aiRestClient = aiRestClient;
        this.objectMapper = objectMapper;
    }

    public AiPredictResponse predict(AiPredictRequest request) {
        try {
            MultipartBodyBuilder body = new MultipartBodyBuilder();
            body.part("candidate_name", request.candidate_name());
            body.part("offer_title", request.offer_title());
            body.part("rubric_name", Path.of(request.rubric_path()).getFileName().toString());
            body.part("cv", new FileSystemResource(request.cv_path()));
            body.part("offer", new FileSystemResource(request.offer_path()));

            return aiRestClient.post()
                .uri(URI.create("/predict/files"))
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(body.build())
                .retrieve()
                .onStatus(HttpStatusCode::isError, (httpRequest, httpResponse) -> {
                    HttpStatusCode status = httpResponse.getStatusCode();
                    String detail = readErrorDetail(httpResponse.getBody().readAllBytes(), status.value());
                    if (status.value() == HttpStatus.SERVICE_UNAVAILABLE.value()) {
                        throw new ResponseStatusException(
                            HttpStatus.SERVICE_UNAVAILABLE,
                            "Erreur du moteur IA : " + detail
                        );
                    }
                    if (status.is4xxClientError()) {
                        throw new ResponseStatusException(status, "Erreur de validation IA : " + detail);
                    }
                    throw new RestClientException(
                        "Erreur IA FastAPI : HTTP " + status.value() + " - " + detail);
                })
                .body(AiPredictResponse.class);
        } catch (ResourceAccessException exception) {
            if (isTimeout(exception)) {
                throw new ResponseStatusException(
                    org.springframework.http.HttpStatus.GATEWAY_TIMEOUT,
                    "Le micro-service IA n’a pas répondu dans le délai autorisé.",
                    exception
                );
            }
            throw new IllegalStateException("Service IA indisponible", exception);
        } catch (RestClientException exception) {
            throw new IllegalStateException("Service IA indisponible", exception);
        }
    }

    public AiPredictResponse predictDemo(
        String cvId,
        String offerTitle,
        String offerText,
        String rubricName
    ) {
        if (!DEMO_CV_IDS.contains(cvId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "CV fictif de démonstration inconnu.");
        }
        try {
            MultiValueMap<String, String> body = new LinkedMultiValueMap<>();
            body.add("cv_id", cvId);
            body.add("offer_title", offerTitle);
            body.add("offer_text", offerText);
            body.add("rubric_name", rubricName);

            return aiRestClient.post()
                .uri(URI.create("/predict/demo"))
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(body)
                .retrieve()
                .onStatus(HttpStatusCode::isError, (httpRequest, httpResponse) -> {
                    HttpStatusCode status = httpResponse.getStatusCode();
                    String detail = readErrorDetail(httpResponse.getBody().readAllBytes(), status.value());
                    if (status.value() == HttpStatus.SERVICE_UNAVAILABLE.value()) {
                        throw new ResponseStatusException(
                            HttpStatus.SERVICE_UNAVAILABLE,
                            "Erreur du moteur IA : " + detail
                        );
                    }
                    if (status.is4xxClientError()) {
                        throw new ResponseStatusException(status, "Erreur de validation IA : " + detail);
                    }
                    throw new RestClientException(
                        "Erreur IA FastAPI : HTTP " + status.value() + " - " + detail);
                })
                .body(AiPredictResponse.class);
        } catch (ResourceAccessException exception) {
            if (isTimeout(exception)) {
                throw new ResponseStatusException(
                    HttpStatus.GATEWAY_TIMEOUT,
                    "Le micro-service IA n’a pas répondu dans le délai autorisé.",
                    exception
                );
            }
            throw new IllegalStateException("Service IA indisponible", exception);
        } catch (RestClientException exception) {
            throw new IllegalStateException("Service IA indisponible", exception);
        }
    }

    private boolean isTimeout(Throwable exception) {
        for (Throwable cause = exception; cause != null; cause = cause.getCause()) {
            if (cause instanceof SocketTimeoutException || cause instanceof HttpTimeoutException) {
                return true;
            }
        }
        return false;
    }

    private String readErrorDetail(byte[] responseBody, int status) {
        try {
            JsonNode detail = objectMapper.readTree(responseBody).path("detail");
            if (detail.isTextual() && !detail.asText().isBlank()) {
                return detail.asText();
            }
            if (detail.isArray()) {
                String messages = StreamSupport.stream(detail.spliterator(), false)
                    .map(error -> {
                        String message = error.path("msg").asText();
                        JsonNode location = error.path("loc");
                        String field = location.isArray()
                            ? StreamSupport.stream(location.spliterator(), false)
                                .map(JsonNode::asText)
                                .filter(part -> !part.equals("body"))
                                .collect(Collectors.joining("."))
                            : "";
                        return message.isBlank() ? "" : field.isBlank() ? message : field + ": " + message;
                    })
                    .filter(message -> !message.isBlank())
                    .collect(Collectors.joining("; "));
                if (!messages.isBlank()) {
                    return messages;
                }
            }
        } catch (JacksonException exception) {
            LOGGER.warn("FastAPI returned a non-JSON error response (HTTP {}).", status, exception);
        }
        return "FastAPI a refusé la requête (HTTP " + status + ").";
    }
}
