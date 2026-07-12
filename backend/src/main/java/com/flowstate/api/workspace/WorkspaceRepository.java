package com.flowstate.api.workspace;

import com.flowstate.api.user.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface WorkspaceRepository extends JpaRepository<Workspace, Long> {
    
    @Query("SELECT w FROM Workspace w WHERE w.owner = :user OR :user MEMBER OF w.members")
    List<Workspace> findAllByUser(@Param("user") User user);
}
