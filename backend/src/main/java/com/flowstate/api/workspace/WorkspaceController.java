package com.flowstate.api.workspace;

import com.flowstate.api.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/workspaces")
@RequiredArgsConstructor
public class WorkspaceController {

    private final WorkspaceService workspaceService;

    @PostMapping
    public ResponseEntity<WorkspaceDTO> createWorkspace(
            @Valid @RequestBody WorkspaceRequest request,
            @AuthenticationPrincipal User currentUser) {
        Workspace workspace = workspaceService.createWorkspace(request, currentUser);
        return ResponseEntity.ok(workspaceService.mapToDTO(workspace));
    }

    @GetMapping
    public ResponseEntity<List<WorkspaceDTO>> getWorkspaces(@AuthenticationPrincipal User currentUser) {
        List<WorkspaceDTO> workspaces = workspaceService.getWorkspacesForUser(currentUser)
                .stream()
                .map(workspaceService::mapToDTO)
                .collect(Collectors.toList());
        return ResponseEntity.ok(workspaces);
    }

    @GetMapping("/{id}")
    public ResponseEntity<WorkspaceDTO> getWorkspaceById(
            @PathVariable Long id,
            @AuthenticationPrincipal User currentUser) {
        Workspace workspace = workspaceService.getWorkspaceById(id, currentUser);
        return ResponseEntity.ok(workspaceService.mapToDTO(workspace));
    }

    @PostMapping("/{id}/members")
    public ResponseEntity<WorkspaceDTO> addMember(
            @PathVariable Long id,
            @RequestParam String email,
            @AuthenticationPrincipal User currentUser) {
        Workspace workspace = workspaceService.addMemberToWorkspace(id, email, currentUser);
        return ResponseEntity.ok(workspaceService.mapToDTO(workspace));
    }
}
