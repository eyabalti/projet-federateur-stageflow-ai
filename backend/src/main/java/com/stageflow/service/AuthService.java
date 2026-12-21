package com.stageflow.service;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Map;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import com.stageflow.dto.AuthDtos;
import com.stageflow.entity.User;
import com.stageflow.repository.UserRepository;
import com.stageflow.exception.AuthException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {
    private static final int MIN_PASSWORD_LENGTH = 8;
    private static final int OTP_VALIDITY_SECONDS = 300;
    private static final int OTP_CODE_BOUND = 1_000_000;

    private record OtpChallenge(String email, String code, String role, Instant expiresAt) {}

    private final UserRepository userRepository;
    private final OtpMailService otpMailService;
    private final AuditLogService auditLogService;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private final SecureRandom random = new SecureRandom();
    private final Map<String, OtpChallenge> challenges = new ConcurrentHashMap<>();

    public AuthService(
        final UserRepository userRepository,
        final OtpMailService otpMailService,
        final AuditLogService auditLogService
    ) {
        this.userRepository = userRepository;
        this.otpMailService = otpMailService;
        this.auditLogService = auditLogService;
    }

    @Transactional
    /**
     * Registers a new user account.
     *
     * @param request registration details
     * @return the created user
     */
    public AuthDtos.UserResponse register(final AuthDtos.RegisterRequest request) {
        String email = normalizedEmail(request.email);
        if (userRepository.findByEmail(email).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cet e-mail est déjà utilisé.");
        }
        String role = request.role == null ? "" : request.role.toUpperCase();
        if (!role.equals("STUDENT") && !role.equals("COMPANY")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Rôle invalide.");
        }
        if (role.equals("COMPANY") && (request.companyName == null || request.companyName.isBlank())) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, "Le nom de l’entreprise est obligatoire.");
        }
        if (request.password == null
                || request.password.length() < MIN_PASSWORD_LENGTH) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Le mot de passe doit contenir au moins 8 caractères.");
        }

        User user = new User();
        user.setEmail(email);
        user.setHashedPassword(passwordEncoder.encode(request.password));
        user.setRole(role);
        user.setFullName(request.fullName == null || request.fullName.isBlank()
                ? (request.companyName == null ? "Utilisateur StageFlow" : request.companyName)
                : request.fullName);
        user.setCompanyName(role.equals("COMPANY") ? request.companyName : null);
        user.setSector(role.equals("COMPANY") ? request.sector : null);
        user.setPhone(role.equals("COMPANY") ? request.phone : null);
        user.setUniversity(role.equals("STUDENT") ? request.university : null);
        user.setStudyLevel(role.equals("STUDENT") ? request.studyLevel : null);
        user.setSkills(role.equals("STUDENT") ? blankToNull(request.skills) : null);
        user.setActive(true);
        user.setApproved(role.equals("ADMIN"));
        user = userRepository.saveAndFlush(user);
        auditLogService.record(user.getId(), "REGISTER", "user", user.getId(), Map.of("role", role));
        return toResponse(user);
    }

    /**
     * Authenticates a user and creates an OTP challenge when required.
     *
     * @param request login details
     * @return login result
     */
    public AuthDtos.LoginResponse login(final AuthDtos.LoginRequest request) {
        String email = normalizedEmail(request.email);
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new AuthException(HttpStatus.UNAUTHORIZED, "Adresse e-mail incorrecte."));
        if (!user.isActive()) {
            throw new AuthException(HttpStatus.UNAUTHORIZED, "Ce compte est désactivé.");
        }
        if (!passwordEncoder.matches(request.password, user.getHashedPassword())) {
            throw new AuthException(HttpStatus.UNAUTHORIZED, "Mot de passe incorrect.");
        }
        if (!user.isApproved()) {
            throw new AuthException(HttpStatus.FORBIDDEN,
                    "Votre compte doit attendre l'approbation de l'administrateur.");
        }

        AuthDtos.LoginResponse response = new AuthDtos.LoginResponse();
        response.userId = user.getId();
        response.fullName = user.getFullName();
        response.companyName = user.getCompanyName();
        response.sector = user.getSector();
        response.address = user.getAddress();
        response.phone = user.getPhone();
        response.description = user.getDescription();
        response.approved = user.isApproved();
        response.university = user.getUniversity();
        response.studyLevel = user.getStudyLevel();
        response.skills = user.getSkills();
        response.email = user.getEmail();
        response.role = user.getRole();

        if (user.getRole().equals("STUDENT") || user.getRole().equals("ADMIN") || user.getRole().equals("COMPANY")) {
            String code = String.format("%06d", random.nextInt(OTP_CODE_BOUND));
            String challengeId = java.util.UUID.randomUUID().toString();
            challenges.put(challengeId, new OtpChallenge(
                    user.getEmail(),
                    code,
                    user.getRole(),
                    Instant.now().plusSeconds(OTP_VALIDITY_SECONDS)));
            response.otpRequired = true;
            response.challengeId = challengeId;
            response.token = null;
            otpMailService.sendOtp(user.getEmail(), code);
        } else {
            response.otpRequired = false;
            response.token = java.util.UUID.randomUUID().toString();
        }
        return response;
    }

    /**
     * Verifies an OTP challenge and completes authentication.
     *
     * @param request OTP verification details
     * @return authenticated login result
     */
    public AuthDtos.LoginResponse verifyOtp(
            final AuthDtos.OtpVerifyRequest request) {
        OtpChallenge challenge = challenges.get(request.challengeId);
        if (challenge == null || challenge.expiresAt().isBefore(Instant.now())) {
            challenges.remove(request.challengeId);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le code OTP est expiré ou invalide.");
        }
        if (!challenge.code().equals(request.code)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Code OTP incorrect.");
        }
        challenges.remove(request.challengeId);
        User user = userRepository.findByEmail(challenge.email())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Utilisateur introuvable."));
        AuthDtos.LoginResponse response = new AuthDtos.LoginResponse();
        response.userId = user.getId();
        response.otpRequired = false;
        response.token = java.util.UUID.randomUUID().toString();
        response.email = user.getEmail();
        response.role = user.getRole();
        response.fullName = user.getFullName();
        response.companyName = user.getCompanyName();
        response.sector = user.getSector();
        response.address = user.getAddress();
        response.phone = user.getPhone();
        response.description = user.getDescription();
        response.approved = user.isApproved();
        response.university = user.getUniversity();
        response.studyLevel = user.getStudyLevel();
        response.skills = user.getSkills();
        auditLogService.record(user.getId(), "LOGIN", "user", user.getId(), Map.of("role", user.getRole()));
        return response;
    }

    @Transactional
    /**
     * Resets a user's password.
     *
     * @param request password reset details
     */
    public void resetPassword(final AuthDtos.PasswordResetRequest request) {
        if (request.newPassword == null
                || request.newPassword.length() < MIN_PASSWORD_LENGTH) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Le nouveau mot de passe doit contenir au moins 8 caracteres.");
        }

        User user = userRepository.findByEmail(normalizedEmail(request.email))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Aucun compte utilise cet e-mail."));
        user.setHashedPassword(passwordEncoder.encode(request.newPassword));
        userRepository.save(user);
        auditLogService.record(user.getId(), "RESET_PASSWORD", "user", user.getId(), Map.of());
    }

    /**
     * Lists every non-administrator user.
     *
     * @return user responses
     */
    public List<AuthDtos.UserResponse> listUsers() {
        return userRepository.findAll().stream()
                .filter(user -> !"ADMIN".equals(user.getRole()))
                .map(this::toResponse)
                .toList();
    }

    /**
     * Updates a user's approval status.
     *
     * @param id user identifier
     * @param approved approval status
     * @return updated user
     */
    public AuthDtos.UserResponse setApproval(final UUID id,
            final boolean approved) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable."));
        user.setApproved(approved);
        if (approved) {
            user.setActive(true);
        }
        return toResponse(userRepository.save(user));
    }

    /**
     * Gets a company profile.
     *
     * @param id company identifier
     * @return company profile
     */
    public AuthDtos.UserResponse getCompanyProfile(final UUID id) {
        return toResponse(findCompany(id));
    }

    @Transactional
    /**
     * Updates a company profile.
     *
     * @param id company identifier
     * @param request profile updates
     * @return updated company profile
     */
    public AuthDtos.UserResponse updateCompanyProfile(final UUID id,
            final AuthDtos.CompanyProfileRequest request) {
        User user = findCompany(id);
        String email = normalizedEmail(request.email);
        userRepository.findByEmail(email)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "Cet e-mail est déjà utilisé.");
                });
        user.setCompanyName(request.companyName.trim());
        user.setEmail(email);
        user.setSector(blankToNull(request.sector));
        user.setAddress(blankToNull(request.address));
        user.setPhone(blankToNull(request.phone));
        user.setDescription(blankToNull(request.description));
        User saved = userRepository.save(user);
        auditLogService.record(id, "UPDATE_PROFILE", "user", id, Map.of("role", "COMPANY"));
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    /**
     * Gets a student profile.
     *
     * @param id student identifier
     * @return student profile
     */
    public AuthDtos.UserResponse getStudentProfile(final UUID id) {
        return toResponse(findStudent(id));
    }

    @Transactional
    /**
     * Updates a student profile.
     *
     * @param id student identifier
     * @param request profile updates
     * @return updated student profile
     */
    public AuthDtos.UserResponse updateStudentProfile(final UUID id,
            final AuthDtos.StudentProfileRequest request) {
        User user = findStudent(id);
        String email = normalizedEmail(request.email);
        userRepository.findByEmail(email)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "Cet e-mail est déjà utilisé.");
                });
        user.setFullName(request.fullName.trim());
        user.setEmail(email);
        user.setPhone(blankToNull(request.phone));
        user.setUniversity(blankToNull(request.university));
        user.setStudyLevel(blankToNull(request.studyLevel));
        user.setSkills(blankToNull(request.skills));
        user.setAddress(blankToNull(request.address));
        User saved = userRepository.save(user);
        auditLogService.record(id, "UPDATE_PROFILE", "user", id, Map.of("role", "STUDENT"));
        return toResponse(saved);
    }

    /**
     * Updates a user's active status.
     *
     * @param id user identifier
     * @param active active status
     * @return updated user
     */
    public AuthDtos.UserResponse setActive(final UUID id,
            final boolean active) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable."));
        user.setActive(active);
        return toResponse(userRepository.save(user));
    }

    private String normalizedEmail(String email) {
        if (email == null || email.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "L’e-mail est obligatoire.");
        }
        return email.trim().toLowerCase();
    }

    private User findCompany(UUID id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Entreprise introuvable."));
        if (!"COMPANY".equals(user.getRole())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ce profil n’est pas un compte entreprise.");
        }
        return user;
    }

    private User findStudent(UUID id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Étudiant introuvable."));
        if (!"STUDENT".equals(user.getRole())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ce profil n’est pas un compte étudiant.");
        }
        return user;
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private AuthDtos.UserResponse toResponse(User user) {
        AuthDtos.UserResponse response = new AuthDtos.UserResponse();
        response.id = user.getId();
        response.email = user.getEmail();
        response.role = user.getRole();
        response.fullName = user.getFullName();
        response.companyName = user.getCompanyName();
        response.sector = user.getSector();
        response.address = user.getAddress();
        response.phone = user.getPhone();
        response.description = user.getDescription();
        response.university = user.getUniversity();
        response.studyLevel = user.getStudyLevel();
        response.skills = user.getSkills();
        response.active = user.isActive();
        response.approved = user.isApproved();
        return response;
    }
}
