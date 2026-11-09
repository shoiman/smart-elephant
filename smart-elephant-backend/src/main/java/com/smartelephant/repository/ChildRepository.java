package com.smartelephant.repository;

import com.smartelephant.model.entity.Child;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ChildRepository extends JpaRepository<Child, Long> {

    /** Profiles of one family, oldest first: the order on "Who is playing?". */
    List<Child> findByParentIdOrderByCreatedAtAsc(Long parentId);
}
