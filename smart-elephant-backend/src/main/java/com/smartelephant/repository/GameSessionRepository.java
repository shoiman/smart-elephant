package com.smartelephant.repository;

import com.smartelephant.model.entity.GameSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface GameSessionRepository extends JpaRepository<GameSession, Long> {

    /**
     * Get last N completed games for a child
     */
    @Query("SELECT gs FROM GameSession gs WHERE gs.child.id = :childId AND gs.completedAt IS NOT NULL " +
            "ORDER BY gs.completedAt DESC")
    List<GameSession> findCompletedGamesByChildId(@Param("childId") Long childId);

    /**
     * Get last 20 games for adaptive difficulty
     */
    @Query(value = "SELECT * FROM game_sessions WHERE child_id = :childId AND completed_at IS NOT NULL " +
            "ORDER BY completed_at DESC LIMIT 20", nativeQuery = true)
    List<GameSession> findLast20ByChildId(@Param("childId") Long childId);

    /** Games finished since this moment, newest first (a period of the progress screen) */
    @Query("SELECT gs FROM GameSession gs WHERE gs.child.id = :childId AND gs.completedAt >= :from " +
            "ORDER BY gs.completedAt DESC")
    List<GameSession> findCompletedSince(@Param("childId") Long childId, @Param("from") java.time.LocalDateTime from);

    /** Games finished since this moment ("today's stars") */
    long countByChildIdAndCompletedAtGreaterThanEqual(Long childId, java.time.LocalDateTime from);

    /** Whose game is it: for the owner check (ChildAccess), without loading the game and the child */
    @Query("SELECT gs.child.id FROM GameSession gs WHERE gs.id = :id")
    Optional<Long> findChildIdById(@Param("id") Long id);

    /** One row of {@link #countCompletedByChildIds}: how many games this child has finished */
    interface ChildGameCount {
        Long getChildId();

        long getGames();
    }

    /**
     * Finished games of several children with one grouped query (the family list needs no query per child).
     * Children without finished games are absent from the result.
     */
    @Query("SELECT gs.child.id AS childId, COUNT(gs) AS games FROM GameSession gs " +
            "WHERE gs.completedAt IS NOT NULL AND gs.child.id IN :childIds GROUP BY gs.child.id")
    List<ChildGameCount> countCompletedByChildIds(@Param("childIds") Collection<Long> childIds);

    /**
     * Get total games count for a child
     */
    @Query("SELECT COUNT(gs) FROM GameSession gs WHERE gs.child.id = :childId AND gs.completedAt IS NOT NULL")
    long countCompletedGames(@Param("childId") Long childId);
}
