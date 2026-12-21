package com.stageflow;

import com.stageflow.dto.AiPredictRequest;
import com.stageflow.service.AiClientService;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.client.ResourceAccessException;
import tools.jackson.databind.ObjectMapper;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;

class AiClientServiceTests {
    private static final AiPredictRequest REQUEST = new AiPredictRequest(
        "CV importé",
        "Stage développeur Java",
        "data/cv.pdf",
        "data/offer.txt",
        "data/rubric.json"
    );

    @Test
    void preservesReadableFastApiValidationDetail() {
        RestClient.Builder builder = RestClient.builder().baseUrl("http://localhost:8000");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        AiClientService service = new AiClientService(builder.build(), new ObjectMapper());
        server.expect(requestTo("http://localhost:8000/predict"))
            .andExpect(method(HttpMethod.POST))
            .andRespond(withStatus(HttpStatus.UNPROCESSABLE_ENTITY)
                .contentType(MediaType.APPLICATION_JSON)
                .body("{\"detail\":\"Aucun texte détecté dans le PDF.\"}"));

        ResponseStatusException exception = assertThrows(
            ResponseStatusException.class,
            () -> service.predict(REQUEST)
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
        server.expect(requestTo("http://localhost:8000/predict"))
            .andExpect(method(HttpMethod.POST))
            .andRespond(withStatus(HttpStatus.UNPROCESSABLE_ENTITY)
                .contentType(MediaType.APPLICATION_JSON)
                .body("{\"detail\":[{\"loc\":[\"body\",\"cv_path\"],\"msg\":\"Field required\",\"input\":\"private-path\"}]}"));

        ResponseStatusException exception = assertThrows(
            ResponseStatusException.class,
            () -> service.predict(REQUEST)
        );

        assertEquals("Erreur de validation IA : cv_path: Field required", exception.getReason());
        server.verify();
    }

    @Test
    void mapsAiSocketTimeoutToGatewayTimeout() {
        RestClient.Builder builder = RestClient.builder().baseUrl("http://localhost:8000");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        AiClientService service = new AiClientService(builder.build(), new ObjectMapper());
        server.expect(requestTo("http://localhost:8000/predict"))
            .andExpect(method(HttpMethod.POST))
            .andRespond(request -> {
                throw new ResourceAccessException(
                    "Read timed out",
                    new java.net.SocketTimeoutException("Read timed out")
                );
            });

        ResponseStatusException exception = assertThrows(
            ResponseStatusException.class,
            () -> service.predict(REQUEST)
        );

        assertEquals(504, exception.getStatusCode().value());
        assertEquals("Le micro-service IA n’a pas répondu dans le délai autorisé.", exception.getReason());
        server.verify();
    }
}
