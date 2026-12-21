package com.stageflow.controller;

import com.stageflow.dto.AuthDtos;
import com.stageflow.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Authentification et profils", description = "Inscription, connexion, profils et administration des comptes.")
public class AuthController {
    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Créer un compte", description = "Crée un compte étudiant ou entreprise en attente d’approbation.")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "Compte créé", content = @Content(schema = @Schema(implementation = AuthDtos.UserResponse.class))),
        @ApiResponse(responseCode = "409", description = "Adresse e-mail déjà utilisée"),
        @ApiResponse(responseCode = "422", description = "Données d’inscription invalides")
    })
    public AuthDtos.UserResponse register(@Valid @RequestBody AuthDtos.RegisterRequest request) {
        return authService.register(request);
    }

    @PostMapping("/login")
    @Operation(summary = "Se connecter", description = "Vérifie les identifiants et déclenche la vérification OTP.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Vérification OTP requise", content = @Content(schema = @Schema(implementation = AuthDtos.LoginResponse.class))),
        @ApiResponse(responseCode = "401", description = "Identifiants invalides"),
        @ApiResponse(responseCode = "403", description = "Compte non approuvé"),
        @ApiResponse(responseCode = "422", description = "Identifiants mal formés")
    })
    public AuthDtos.LoginResponse login(@Valid @RequestBody AuthDtos.LoginRequest request) {
        return authService.login(request);
    }

    @PostMapping("/otp/verify")
    @Operation(summary = "Vérifier le code OTP", description = "Valide le code reçu par e-mail après la connexion.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Code vérifié", content = @Content(schema = @Schema(implementation = AuthDtos.LoginResponse.class))),
        @ApiResponse(responseCode = "400", description = "Code expiré ou challenge invalide"),
        @ApiResponse(responseCode = "401", description = "Code OTP incorrect")
    })
    public AuthDtos.LoginResponse verifyOtp(@Valid @RequestBody AuthDtos.OtpVerifyRequest request) {
        return authService.verifyOtp(request);
    }

    @PostMapping("/password/reset")
    @Operation(summary = "Réinitialiser le mot de passe", description = "Définit un nouveau mot de passe pour un compte existant.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Mot de passe modifié", content = @Content(schema = @Schema(implementation = AuthDtos.PasswordResetResponse.class))),
        @ApiResponse(responseCode = "404", description = "Compte introuvable"),
        @ApiResponse(responseCode = "422", description = "Mot de passe invalide")
    })
    public AuthDtos.PasswordResetResponse resetPassword(@Valid @RequestBody AuthDtos.PasswordResetRequest request) {
        authService.resetPassword(request);
        AuthDtos.PasswordResetResponse response = new AuthDtos.PasswordResetResponse();
        response.message = "Mot de passe modifie avec succes.";
        return response;
    }

    @GetMapping("/admin/users")
    @Operation(summary = "Lister les utilisateurs", description = "Retourne les comptes étudiants et entreprises.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Liste des utilisateurs", content = @Content(array = @ArraySchema(schema = @Schema(implementation = AuthDtos.UserResponse.class))))
    })
    public List<AuthDtos.UserResponse> listUsers() {
        return authService.listUsers();
    }

    @GetMapping("/company/{id}/profile")
    @Operation(summary = "Consulter le profil entreprise", description = "Retourne les informations du profil d’une entreprise.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Profil entreprise", content = @Content(schema = @Schema(implementation = AuthDtos.UserResponse.class))),
        @ApiResponse(responseCode = "404", description = "Entreprise introuvable")
    })
    public AuthDtos.UserResponse getCompanyProfile(@PathVariable UUID id) {
        return authService.getCompanyProfile(id);
    }

    @PutMapping("/company/{id}/profile")
    @Operation(summary = "Modifier le profil entreprise", description = "Met à jour les informations publiques de l’entreprise.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Profil modifié", content = @Content(schema = @Schema(implementation = AuthDtos.UserResponse.class))),
        @ApiResponse(responseCode = "422", description = "Données de profil invalides")
    })
    public AuthDtos.UserResponse updateCompanyProfile(
            @PathVariable UUID id,
            @Valid @RequestBody AuthDtos.CompanyProfileRequest request) {
        return authService.updateCompanyProfile(id, request);
    }

    @GetMapping("/student/{id}/profile")
    @Operation(summary = "Consulter le profil étudiant", description = "Retourne les informations du profil d’un étudiant.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Profil étudiant", content = @Content(schema = @Schema(implementation = AuthDtos.UserResponse.class))),
        @ApiResponse(responseCode = "404", description = "Étudiant introuvable")
    })
    public AuthDtos.UserResponse getStudentProfile(@PathVariable UUID id) {
        return authService.getStudentProfile(id);
    }

    @PutMapping("/student/{id}/profile")
    @Operation(summary = "Modifier le profil étudiant", description = "Met à jour les informations académiques et les compétences de l’étudiant.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Profil modifié", content = @Content(schema = @Schema(implementation = AuthDtos.UserResponse.class))),
        @ApiResponse(responseCode = "422", description = "Données de profil invalides")
    })
    public AuthDtos.UserResponse updateStudentProfile(
            @PathVariable UUID id,
            @Valid @RequestBody AuthDtos.StudentProfileRequest request) {
        return authService.updateStudentProfile(id, request);
    }

    @PatchMapping("/admin/users/{id}/approval")
    @Operation(summary = "Approuver ou refuser un compte", description = "Modifie l’état d’approbation d’un compte utilisateur.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Approbation mise à jour", content = @Content(schema = @Schema(implementation = AuthDtos.UserResponse.class))),
        @ApiResponse(responseCode = "404", description = "Utilisateur introuvable")
    })
    public AuthDtos.UserResponse setApproval(@PathVariable UUID id, @RequestParam boolean approved) {
        return authService.setApproval(id, approved);
    }

    @PatchMapping("/admin/users/{id}/active")
    @Operation(summary = "Activer ou désactiver un compte", description = "Modifie l’état actif d’un compte utilisateur.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "État du compte mis à jour", content = @Content(schema = @Schema(implementation = AuthDtos.UserResponse.class))),
        @ApiResponse(responseCode = "404", description = "Utilisateur introuvable")
    })
    public AuthDtos.UserResponse setActive(@PathVariable UUID id, @RequestParam boolean active) {
        return authService.setActive(id, active);
    }
}
