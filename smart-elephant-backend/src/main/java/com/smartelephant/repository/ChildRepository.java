package com.smartelephant.repository;

import com.smartelephant.model.entity.Child;
import com.smartelephant.model.enums.Avatar;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ChildRepository extends JpaRepository<Child, Long> {

    /** Profiles of one family, oldest first: the order on "Who is playing?". */
    List<Child> findByParentIdOrderByCreatedAtAsc(Long parentId);

    /** Is the avatar used by any child of this family (when creating a profile)? */
    boolean existsByParentIdAndAvatar(Long parentId, Avatar avatar);

    /** Is the avatar used by another child of this family (when editing the child with this id)? */
    boolean existsByParentIdAndAvatarAndIdNot(Long parentId, Avatar avatar, Long childId);
}
