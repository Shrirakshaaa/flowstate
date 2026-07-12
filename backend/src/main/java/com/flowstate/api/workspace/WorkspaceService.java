package com.flowstate.api.workspace;

import com.flowstate.api.exception.BadRequestException;
import com.flowstate.api.exception.ResourceNotFoundException;
import com.flowstate.api.user.User;
import com.flowstate.api.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class WorkspaceService {

    private final WorkspaceRepository workspaceRepository;
    private final UserRepository userRepository;

    @Transactional
    public Workspace createWorkspace(WorkspaceRequest request, User owner) {
        Workspace workspace = Workspace.builder()
                .name(request.getName())
                .description(request.getDescription())
                .owner(owner)
                .build();
        return workspaceRepository.save(workspace);
    }

    public List<Workspace> getWorkspacesForUser(User user) {
        return workspaceRepository.findAllByUser(user);
    }

    public Workspace getWorkspaceById(Long id, User user) {
        Workspace workspace = workspaceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Workspace not found"));

        if (!workspace.getOwner().getId().equals(user.getId()) && !workspace.getMembers().contains(user)) {
            throw new AccessDeniedException("You do not have access to this workspace");
        }

        return workspace;
    }

    @Transactional
    public Workspace addMemberToWorkspace(Long workspaceId, String email, User currentUser) {
        Workspace workspace = workspaceRepository.findById(workspaceId)
                .orElseThrow(() -> new ResourceNotFoundException("Workspace not found"));

        if (!workspace.getOwner().getId().equals(currentUser.getId())) {
            throw new AccessDeniedException("Only the workspace owner can add members");
        }

        User member = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));

        if (workspace.getOwner().getId().equals(member.getId()) || workspace.getMembers().contains(member)) {
            throw new BadRequestException("User is already a member of this workspace");
        }

        workspace.getMembers().add(member);
        return workspaceRepository.save(workspace);
    }

    public WorkspaceDTO mapToDTO(Workspace workspace) {
        return WorkspaceDTO.builder()
                .id(workspace.getId())
                .name(workspace.getName())
                .description(workspace.getDescription())
                .ownerId(workspace.getOwner().getId())
                .ownerName(workspace.getOwner().getFullName())
                .memberIds(workspace.getMembers().stream().map(User::getId).collect(Collectors.toList()))
                .createdAt(workspace.getCreatedAt())
                .build();
    }
}
