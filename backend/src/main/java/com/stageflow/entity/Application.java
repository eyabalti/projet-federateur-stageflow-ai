package com.stageflow.entity;

import java.time.OffsetDateTime;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import org.hibernate.annotations.UuidGenerator;

@Entity
@Table(name = "applications")
public class Application {

    @Id
    @UuidGenerator
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "offer_id", nullable = false)
    private Offer offer;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    @Column(name = "cv_id", nullable = true)
    private UUID cvId;

    @Column(nullable = false, length = 20)
    private String status;
    @Column(name = "cover_letter", columnDefinition = "text")
    private String coverLetter;

    @Column(name = "decision_message", columnDefinition = "text")
    private String decisionMessage;

    @Column(name = "cv_review_status", length = 30)
    private String cvReviewStatus;

    @Column(name = "cv_review_message", columnDefinition = "text")
    private String cvReviewMessage;

    @Column(name = "created_at", insertable = false, updatable = false)
    private OffsetDateTime createdAt;
    @Column(name = "updated_at", insertable = false, updatable = false)
    private OffsetDateTime updatedAt;

    @PrePersist
    void prepare() {
        if (status == null) status = "SUBMITTED";
        if (cvReviewStatus == null) cvReviewStatus = cvId == null ? "MISSING" : "PENDING_REVIEW";
        if (createdAt == null) createdAt = OffsetDateTime.now();
        if (updatedAt == null) updatedAt = createdAt;
    }

    @PreUpdate
    void touch() {
        updatedAt = OffsetDateTime.now();
    }

    public UUID getId() { return id; }
    public Offer getOffer() { return offer; }
    public User getStudent() { return student; }
    public UUID getCvId() { return cvId; }
    public String getStatus() { return status; }
    public void setOffer(Offer offer) { this.offer = offer; }
    public void setStudent(User student) { this.student = student; }
    public void setCvId(UUID cvId) { this.cvId = cvId; }
    public void setStatus(String status) { this.status = status; }
    public String getCoverLetter() { return coverLetter; }
    public void setCoverLetter(String coverLetter) { this.coverLetter = coverLetter; }
    public String getDecisionMessage() { return decisionMessage; }
    public void setDecisionMessage(String decisionMessage) { this.decisionMessage = decisionMessage; }
    public String getCvReviewStatus() { return cvReviewStatus; }
    public void setCvReviewStatus(String cvReviewStatus) { this.cvReviewStatus = cvReviewStatus; }
    public String getCvReviewMessage() { return cvReviewMessage; }
    public void setCvReviewMessage(String cvReviewMessage) { this.cvReviewMessage = cvReviewMessage; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
}
