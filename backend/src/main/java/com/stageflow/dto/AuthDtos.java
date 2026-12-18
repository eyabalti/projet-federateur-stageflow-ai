package com.stageflow.dto;

public class AuthDtos {
    public static class RegisterRequest {
        @jakarta.validation.constraints.NotBlank
        @jakarta.validation.constraints.Pattern(regexp = "STUDENT|COMPANY")
        public String role;
        @jakarta.validation.constraints.NotBlank
        @jakarta.validation.constraints.Size(max = 150)
        public String fullName;
        @jakarta.validation.constraints.NotBlank
        @jakarta.validation.constraints.Email
        @jakarta.validation.constraints.Size(max = 255)
        public String email;
        @jakarta.validation.constraints.NotBlank
        @jakarta.validation.constraints.Size(min = 8, max = 100)
        public String password;
        @jakarta.validation.constraints.Size(max = 150)
        public String companyName;
        @jakarta.validation.constraints.Size(max = 150)
        public String university;
        @jakarta.validation.constraints.Size(max = 50)
        public String studyLevel;
        @jakarta.validation.constraints.Size(max = 2000)
        public String skills;
        @jakarta.validation.constraints.Size(max = 150)
        public String sector;
        @jakarta.validation.constraints.Size(max = 50)
        public String phone;
    }

    public static class LoginRequest {
        @jakarta.validation.constraints.NotBlank
        @jakarta.validation.constraints.Email
        @jakarta.validation.constraints.Size(max = 255)
        public String email;
        @jakarta.validation.constraints.NotBlank
        @jakarta.validation.constraints.Size(min = 8, max = 100)
        public String password;
    }

    public static class LoginResponse {
        public java.util.UUID userId;
        public boolean otpRequired;
        public String challengeId;
        public String email;
        public String role;
        public String token;
        public String fullName;
        public String companyName;
        public String sector;
        public String address;
        public String phone;
        public String description;
        public boolean approved;
        public String university;
        public String studyLevel;
        public String skills;
    }

    public static class OtpVerifyRequest {
        @jakarta.validation.constraints.NotBlank
        @jakarta.validation.constraints.Size(max = 64)
        public String challengeId;
        @jakarta.validation.constraints.NotBlank
        @jakarta.validation.constraints.Pattern(regexp = "\\d{6}")
        public String code;
    }

    public static class PasswordResetRequest {
        @jakarta.validation.constraints.NotBlank
        @jakarta.validation.constraints.Email
        @jakarta.validation.constraints.Size(max = 255)
        public String email;
        @jakarta.validation.constraints.NotBlank
        @jakarta.validation.constraints.Size(min = 8, max = 100)
        public String newPassword;
    }

    public static class PasswordResetResponse {
        public String message;
    }

    public static class UserResponse {
        public java.util.UUID id;
        public String email;
        public String role;
        public String fullName;
        public String companyName;
        public String sector;
        public String address;
        public String phone;
        public String description;
        public String university;
        public String studyLevel;
        public String skills;
        public boolean active;
        public boolean approved;
    }

    public static class CompanyProfileRequest {
        @jakarta.validation.constraints.NotBlank
        public String companyName;
        @jakarta.validation.constraints.NotBlank
        @jakarta.validation.constraints.Email
        public String email;
        public String sector;
        public String address;
        public String phone;
        public String description;
    }

    public static class StudentProfileRequest {
        @jakarta.validation.constraints.NotBlank
        public String fullName;
        @jakarta.validation.constraints.NotBlank
        @jakarta.validation.constraints.Email
        public String email;
        public String phone;
        public String university;
        public String studyLevel;
        public String skills;
        public String address;
    }
}
