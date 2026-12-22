package com.stageflow;

import com.stageflow.dto.AiPredictRequest;
import com.stageflow.service.AiClientService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.client.ResourceAccessException;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;

class AiClientServiceTests {
    @TempDir
    Path temporaryDirectory;

    private AiPredictRequest request;

    @BeforeEach
    void createRequestFiles() throws IOException {
        Path cv = Files.writeString(temporaryDirectory.resolve("candidate.pdf"), "%PDF-1.4");
        Path offer = Files.writeString(temporaryDirectory.resolve("offer.txt"), "Stage Java");
        Path rubric = temporaryDirectory.resolve("offre_01_java.json");
        request = new AiPredictRequest(
            "CV importé",
            "Stage développeur Java",
            cv.toString(),
            offer.toString(),
            rubric.toString()
        );
    }

    @Test
    void preservesReadableFastApiValidationDetail() {
        RestClient.Builder builder = RestClient.builder().baseUrl("http://localhost:8000");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        AiClientService service = new AiClientService(builder.build(), new ObjectMapper());
        server.expect(requestTo("http://localhost:8000/predict/files"))
            .andExpect(method(HttpMethod.POST))
            .andExpect(content().contentTypeCompatibleWith(MediaType.MULTIPART_FORM_DATA))
            .andRespond(withStatus(HttpStatus.UNPROCESSABLE_ENTITY)
                .contentType(MediaType.APPLICATION_JSON)
                .body("{\"detail\":\"Aucun texte détecté dans le PDF.\"}"));

        ResponseStatusException exception = assertThrows(
            ResponseStatusException.class,
            () -> service.predict(request)
        );

        assertEquals(422, exception.getStatusCode().value());
        assertEquals("Erreur de validation IA : Aucun texte détecté dans le PDF.", exception.getReason());
        server.verify();
    }

    @Test
    void omitsSubmittedValuesFromPydanticValidationErrors() {
        RestClient.Builder builder = RestClient.builder().baseUrl("http://localhost:8000");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        AiClientService service = new AiClientService(builder.build(), new ObjectMapper());
        server.expect(requestTo("http://localhost:8000/predict/files"))
            .andExpect(method(HttpMethod.POST))
            .andRespond(withStatus(HttpStatus.UNPROCESSABLE_ENTITY)
                .contentType(MediaType.APPLICATION_JSON)
                .body("{\"detail\":[{\"loc\":[\"body\",\"cv\"],\"msg\":\"Field required\",\"input\":\"private-path\"}]}"));

        ResponseStatusException exception = assertThrows(
            ResponseStatusException.class,
            () -> service.predict(request)
        );

        assertEquals("Erreur de validation IA : cv: Field required", exception.getReason());
        server.verify();
    }

    @Test
    void preservesUnavailableSemanticEngineDetail() {
        RestClient.Builder builder = RestClient.builder().baseUrl("http://localhost:8000");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        AiClientService service = new AiClientService(builder.build(), new ObjectMapper());
        server.expect(requestTo("http://localhost:8000/predict/files"))
            .andExpect(method(HttpMethod.POST))
            .andRespond(withStatus(HttpStatus.SERVICE_UNAVAILABLE)
                .contentType(MediaType.APPLICATION_JSON)
                .body("{\"detail\":\"Le moteur sémantique local Ollama est indisponible.\"}"));

        ResponseStatusException exception = assertThrows(
            ResponseStatusException.class,
            () -> service.predict(request)
        );

        assertEquals(503, exception.getStatusCode().value());
        assertEquals(
            "Erreur du moteur IA : Le moteur sémantique local Ollama est indisponible.",
            exception.getReason()
        );
        server.verify();
    }

    @Test
    void mapsAiSocketTimeoutToGatewayTimeout() {
        RestClient.Builder builder = RestClient.builder().baseUrl("http://localhost:8000");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        AiClientService service = new AiClientService(builder.build(), new ObjectMapper());
        server.expect(requestTo("http://localhost:8000/predict/files"))
            .andExpect(method(HttpMethod.POST))
            .andRespond(request -> {
                throw new ResourceAccessException(
                    "Read timed out",
                    new java.net.SocketTimeoutException("Read timed out")
                );
            });

        ResponseStatusException exception = assertThrows(
            ResponseStatusException.class,
            () -> service.predict(request)
        );

        assertEquals(504, exception.getStatusCode().value());
        assertEquals("Le micro-service IA n’a pas répondu dans le délai autorisé.", exception.getReason());
        server.verify();
    }

    @Test
    void sendsSyntheticCvAndSelectedCompanyOfferToAiService() {
        RestClient.Builder builder = RestClient.builder().baseUrl("http://localhost:8000");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        AiClientService service = new AiClientService(builder.build(), new ObjectMapper());
        server.expect(requestTo("http://localhost:8000/predict/demo"))
            .andExpect(method(HttpMethod.POST))
            .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_FORM_URLENCODED))
            .andExpect(content().string(org.hamcrest.Matchers.containsString("cv_id=cv-yassine-ben-ali")))
            .andExpect(content().string(org.hamcrest.Matchers.containsString("offer_title=Stage+React+publi%C3%A9")))
            .andRespond(withStatus(HttpStatus.OK)
                .contentType(MediaType.APPLICATION_JSON)
                .body("""
                    {
                      "candidate_name": "Yassine Ben Ali",
                      "offer_title": "Stage React publié",
                      "rubric_name": "Grille React",
                      "rubric_version": 1,
                      "model_version": "Gemini",
                      "score_competences": 30,
                      "score_experiences": 15,
                      "score_projets": 8,
                      "score_formation": 5,
                      "score_total": 58,
                      "competences_presentes": ["JavaScript"],
                      "competences_manquantes": ["React"],
                      "latency_ms": 1200,
                      "details": []
                    }
                    """));

        var result = service.predictDemo(
            "cv-yassine-ben-ali",
            "Stage React publié",
            "Stage React publié\nDévelopper une interface.",
            "offre_02_react.json"
        );

        assertEquals("Stage React publié", result.offerTitle());
        assertEquals(58, result.scoreTotal());
        server.verify();
    }

    @Test
    void rejectsUnknownSyntheticCvBeforeCallingAiService() {
        RestClient.Builder builder = RestClient.builder().baseUrl("http://localhost:8000");
        AiClientService service = new AiClientService(builder.build(), new ObjectMapper());

        ResponseStatusException exception = assertThrows(
            ResponseStatusException.class,
            () -> service.predictDemo("cv-inapproprie-test", "Offre", "Texte", "offre_01_java.json")
        );

        assertEquals(400, exception.getStatusCode().value());
    }
}
