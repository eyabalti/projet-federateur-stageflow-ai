package com.stageflow.dto;

public class ApplicationResponse {
    public java.util.UUID id;
    public java.util.UUID offerId;
    public String offerTitle;
    public java.util.UUID studentId;
    public String studentName;
    public String studentEmail;
    public String university;
    public String studyLevel;
    public String status;
    public String coverLetter;
    public String decisionMessage;
    public java.time.OffsetDateTime createdAt;
    public java.time.OffsetDateTime updatedAt;
    public java.util.UUID cvId;
    public String cvFileName;
    public String cvDownloadPath;
    public String cvReviewStatus;
    public String cvReviewMessage;
    public Integer aiScore;
    public Integer aiScoreSkills;
    public Integer aiScoreExperience;
    public Integer aiScoreProjects;
    public Integer aiScoreEducation;
    public String analysisRubricName;
    public Integer analysisRubricVersion;
    public java.util.List<String> commonSkills;
    public java.util.List<String> missingSkills;
    public java.util.List<AnalysisCriterionResponse> analysisDetails;
}
