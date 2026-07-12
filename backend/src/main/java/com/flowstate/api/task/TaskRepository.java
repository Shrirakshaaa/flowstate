package com.flowstate.api.task;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface TaskRepository extends JpaRepository<Task, Long> {
    List<Task> findByProjectIdOrderByPositionAsc(Long projectId);
    
    @Query("SELECT COALESCE(MAX(t.position), -1) FROM Task t WHERE t.project.id = :projectId AND t.status = :status")
    int findMaxPositionByProjectIdAndStatus(@Param("projectId") Long projectId, @Param("status") TaskStatus status);
}
