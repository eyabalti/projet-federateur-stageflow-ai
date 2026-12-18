package com.stageflow.repository;

import java.util.UUID;
import java.util.Optional;

import com.stageflow.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByEmail(String email);
}
