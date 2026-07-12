package com.flowstate.api.project;

import com.flowstate.api.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/projects")
@RequiredArgsConstructor
public class ProjectController {

    private final ProjectService projectService;

    @PostMapping
    public ResponseEntity<ProjectDTO> createProject(
            @Valid @RequestBody ProjectRequest request,
            @AuthenticationPrincipal User currentUser) {
        Project project = projectService.createProject(request, currentUser);
        return ResponseEntity.ok(projectService.mapToDTO(project));
    }

    @GetMapping("/workspace/{workspaceId}")
    public ResponseEntity<List<ProjectDTO>> getProjectsByWorkspace(
            @PathVariable Long workspaceId,
            @AuthenticationPrincipal User currentUser) {
        List<ProjectDTO> projects = projectService.getProjectsInWorkspace(workspaceId, currentUser)
                .stream()
                .map(projectService::mapToDTO)
                .collect(Collectors.toList());
        return ResponseEntity.ok(projects);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProjectDTO> getProjectById(
            @PathVariable Long id,
            @AuthenticationPrincipal User currentUser) {
        Project project = projectService.getProjectById(id, currentUser);
        return ResponseEntity.ok(projectService.mapToDTO(project));
    }
}
