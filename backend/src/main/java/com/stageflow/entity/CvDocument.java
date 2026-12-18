package com.stageflow.entity;

import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.UuidGenerator;

@Entity
@Table(name = "cv_documents")
public class CvDocument {

    @Id
    @UuidGenerator
    private UUID id;

    @Column(name = "student_id", nullable = false)
    private UUID studentId;

    @Column(name = "file_path", nullable = false, length = 500)
    private String filePath;

    @Column(name = "file_name", nullable = false, length = 255)
    private String fileName;

    @Column(name = "file_size_bytes", nullable = false)
    private int fileSizeBytes;

    @Column(name = "mime_type", nullable = false, length = 100)
    private String mimeType = "application/pdf";

    @Column(name = "extracted_text", columnDefinition = "text")
    private String extractedText;

    public UUID getId() { return id; }
    public UUID getStudentId() { return studentId; }
    public String getFilePath() { return filePath; }
    public String getFileName() { return fileName; }
    public int getFileSizeBytes() { return fileSizeBytes; }
    public String getMimeType() { return mimeType; }
    public String getExtractedText() { return extractedText; }
    public void setStudentId(UUID studentId) { this.studentId = studentId; }
    public void setFilePath(String filePath) { this.filePath = filePath; }
    public void setFileName(String fileName) { this.fileName = fileName; }
    public void setFileSizeBytes(int fileSizeBytes) { this.fileSizeBytes = fileSizeBytes; }
    public void setMimeType(String mimeType) { this.mimeType = mimeType; }
    public void setExtractedText(String extractedText) { this.extractedText = extractedText; }
}
