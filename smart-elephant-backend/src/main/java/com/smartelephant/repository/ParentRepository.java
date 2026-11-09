package com.smartelephant.repository;

import com.smartelephant.model.entity.Parent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ParentRepository extends JpaRepository<Parent, Long> {

    /** The email must already be lower-cased by the caller (it is stored that way). */
    Optional<Parent> findByEmail(String email);

    boolean existsByEmail(String email);
}
