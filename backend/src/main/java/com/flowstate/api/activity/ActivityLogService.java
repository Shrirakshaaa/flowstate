package com.flowstate.api.activity;

import com.flowstate.api.project.Project;
import com.flowstate.api.project.ProjectService;
import com.flowstate.api.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ActivityLogService {

    private final ActivityLogRepository activityLogRepository;
    
    @Lazy
    private final ProjectService projectService;

    @Transactional
    public void logActivity(String message, User user, Project project) {
        ActivityLog log = ActivityLog.builder()
                .message(message)
                .user(user)
                .project(project)
                .build();
        activityLogRepository.save(log);
    }

    public List<ActivityLog> getLogsByProject(Long projectId, User user) {
        projectService.getProjectById(projectId, user);
        return activityLogRepository.findByProjectIdOrderByCreatedAtDesc(projectId);
    }

    public ActivityLogDTO mapToDTO(ActivityLog log) {
        return ActivityLogDTO.builder()
                .id(log.getId())
                .message(log.getMessage())
                .userId(log.getUser().getId())
                .userName(log.getUser().getFullName())
                .projectId(log.getProject().getId())
                .createdAt(log.getCreatedAt())
                .build();
    }
}
