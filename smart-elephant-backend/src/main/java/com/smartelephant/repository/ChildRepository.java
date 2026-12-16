package com.smartelephant.repository;

import com.smartelephant.model.entity.Child;
import com.smartelephant.model.enums.Avatar;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface ChildRepository extends JpaRepository<Child, Long> {

    /** Profiles of one family, oldest first: the order on "Who is playing?". */
    List<Child> findByParentIdOrderByCreatedAtAsc(Long parentId);

    /** The child, only if it belongs to this parent (edit / delete) */
    Optional<Child> findByIdAndParentId(Long id, Long parentId);

    long countByParentId(Long parentId);

    /** Is the avatar used by any child of this family (when creating a profile)? */
    boolean existsByParentIdAndAvatar(Long parentId, Avatar avatar);

    /** Is the avatar used by another child of this family (when editing the child with this id)? */
    boolean existsByParentIdAndAvatarAndIdNot(Long parentId, Avatar avatar, Long childId);

    /**
     * Removes guests created before the cutoff. Their games, answers, progress and stickers
     * go with them through ON DELETE CASCADE in the database.
     *
     * @return number of removed guests
     */
    @Modifying
    @Query("DELETE FROM Child c WHERE c.guest = true AND c.createdAt < :cutoff")
    int deleteGuestsCreatedBefore(@Param("cutoff") LocalDateTime cutoff);
}
