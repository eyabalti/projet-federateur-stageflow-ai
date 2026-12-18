package com.stageflow;

import com.stageflow.exception.GlobalExceptionHandler;
import com.stageflow.controller.AuthController;
import com.stageflow.dto.AuthDtos;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.validation.BeanPropertyBindingResult;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.core.MethodParameter;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class StageflowApplicationTests {
	@Autowired
	private MockMvc mockMvc;

	@Test
	void contextLoads() {
	}

	@Test
	void unreadableRequestBodyReturnsBadRequest() {
		var response = new GlobalExceptionHandler()
			.handleUnreadableBody(null);

		assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
		assertEquals("Le corps de la requête est invalide.", response.getBody().get("message"));
	}

	@Test
	void beanValidationErrorsReturn422() throws Exception {
		mockMvc.perform(post("/api/v1/auth/register")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
					{"role":"ADMIN","fullName":"","email":"not-an-email","password":"short"}
					"""))
			.andExpect(status().isUnprocessableEntity())
			.andExpect(jsonPath("$.status").value(422));
	}

	@Test
	void invalidAnalysisRequestReturns422WithoutCallingAi() throws Exception {
		mockMvc.perform(post("/api/v1/analyze")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
					{"applicationId":null,"requestedBy":"22222222-2222-4222-8222-222222222222"}
					"""))
			.andExpect(status().isUnprocessableEntity())
			.andExpect(jsonPath("$.message").exists());
	}

	@Test
	void swaggerDocumentsTheVersionedAnalysisEndpoint() throws Exception {
		mockMvc.perform(get("/v3/api-docs"))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.info.title").value("StageFlow API"))
			.andExpect(jsonPath("$.paths['/api/v1/analyze'].post.summary").value("Analyser une candidature"))
			.andExpect(jsonPath("$.paths['/api/v1/applications'].post.summary").value("Déposer une candidature"));
	}

	@Test
	void validationHandlerUses422() throws Exception {
		MethodParameter parameter = new MethodParameter(
			AuthController.class.getMethod("register", AuthDtos.RegisterRequest.class), 0);
		var bindingResult = new BeanPropertyBindingResult(new AuthDtos.RegisterRequest(), "request");
		bindingResult.addError(new FieldError("request", "email", "adresse invalide"));
		var exception = new MethodArgumentNotValidException(parameter, bindingResult);

		var response = new GlobalExceptionHandler().handleValidation(exception);

		assertEquals(HttpStatus.UNPROCESSABLE_ENTITY, response.getStatusCode());
		assertEquals(422, response.getBody().get("status"));
	}
}
