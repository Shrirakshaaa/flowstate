package com.flowstate.api.project;

import com.flowstate.api.exception.ResourceNotFoundException;
import com.flowstate.api.user.User;
import com.flowstate.api.workspace.Workspace;
import com.flowstate.api.workspace.WorkspaceService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final WorkspaceService workspaceService;

    @Transactional
    public Project createProject(ProjectRequest request, User user) {
        Workspace workspace = workspaceService.getWorkspaceById(request.getWorkspaceId(), user);

        Project project = Project.builder()
                .name(request.getName())
                .description(request.getDescription())
                .workspace(workspace)
                .build();

        return projectRepository.save(project);
    }

    public List<Project> getProjectsInWorkspace(Long workspaceId, User user) {
        workspaceService.getWorkspaceById(workspaceId, user);
        return projectRepository.findByWorkspaceId(workspaceId);
    }

    public Project getProjectById(Long projectId, User user) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found"));

        workspaceService.getWorkspaceById(project.getWorkspace().getId(), user);

        return project;
    }

    public ProjectDTO mapToDTO(Project project) {
        return ProjectDTO.builder()
                .id(project.getId())
                .name(project.getName())
                .description(project.getDescription())
                .workspaceId(project.getWorkspace().getId())
                .createdAt(project.getCreatedAt())
                .build();
    }
}
