package com.flowstate.api.task;

import com.flowstate.api.activity.ActivityLogService;
import com.flowstate.api.exception.ResourceNotFoundException;
import com.flowstate.api.project.Project;
import com.flowstate.api.project.ProjectService;
import com.flowstate.api.user.User;
import com.flowstate.api.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TaskService {

    private final TaskRepository taskRepository;
    private final ProjectService projectService;
    private final UserRepository userRepository;
    private final ActivityLogService activityLogService;

    @Transactional
    public Task createTask(TaskRequest request, User creator) {
        Project project = projectService.getProjectById(request.getProjectId(), creator);

        User assignee = null;
        if (request.getAssigneeId() != null) {
            assignee = userRepository.findById(request.getAssigneeId())
                    .orElseThrow(() -> new ResourceNotFoundException("Assignee not found"));
        }

        int maxPosition = taskRepository.findMaxPositionByProjectIdAndStatus(project.getId(), request.getStatus() != null ? request.getStatus() : TaskStatus.TODO);

        Task task = Task.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .status(request.getStatus() != null ? request.getStatus() : TaskStatus.TODO)
                .priority(request.getPriority() != null ? request.getPriority() : TaskPriority.MEDIUM)
                .position(maxPosition + 1)
                .project(project)
                .assignee(assignee)
                .creator(creator)
                .dueDate(request.getDueDate())
                .build();

        Task savedTask = taskRepository.save(task);
        activityLogService.logActivity(
                String.format("created task '%s'", task.getTitle()),
                creator,
                project
        );
        return savedTask;
    }

    @Transactional
    public Task updateTask(Long taskId, TaskRequest request, User user) {
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found"));

        projectService.getProjectById(task.getProject().getId(), user);

        User assignee = null;
        if (request.getAssigneeId() != null) {
            assignee = userRepository.findById(request.getAssigneeId())
                    .orElseThrow(() -> new ResourceNotFoundException("Assignee not found"));
        }

        task.setTitle(request.getTitle());
        task.setDescription(request.getDescription());
        if (request.getStatus() != null && task.getStatus() != request.getStatus()) {
            int maxPos = taskRepository.findMaxPositionByProjectIdAndStatus(task.getProject().getId(), request.getStatus());
            task.setStatus(request.getStatus());
            task.setPosition(maxPos + 1);
        }
        if (request.getPriority() != null) {
            task.setPriority(request.getPriority());
        }
        task.setAssignee(assignee);
        task.setDueDate(request.getDueDate());

        Task savedTask = taskRepository.save(task);
        activityLogService.logActivity(
                String.format("updated task '%s'", task.getTitle()),
                user,
                task.getProject()
        );
        return savedTask;
    }

    @Transactional
    public Task updateTaskStatusAndPosition(Long taskId, TaskStatusPositionRequest request, User user) {
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found"));

        projectService.getProjectById(task.getProject().getId(), user);

        TaskStatus sourceStatus = task.getStatus();
        TaskStatus targetStatus = request.getStatus();
        int targetPosition = request.getPosition();

        List<Task> allTasks = taskRepository.findByProjectIdOrderByPositionAsc(task.getProject().getId());

        List<Task> targetColumnTasks = allTasks.stream()
                .filter(t -> t.getStatus() == targetStatus && !t.getId().equals(task.getId()))
                .sorted(Comparator.comparingInt(Task::getPosition))
                .collect(Collectors.toList());

        if (targetPosition < 0) {
            targetPosition = 0;
        }
        if (targetPosition > targetColumnTasks.size()) {
            targetPosition = targetColumnTasks.size();
        }
        targetColumnTasks.add(targetPosition, task);

        for (int i = 0; i < targetColumnTasks.size(); i++) {
            Task t = targetColumnTasks.get(i);
            t.setStatus(targetStatus);
            t.setPosition(i);
            taskRepository.save(t);
        }

        if (sourceStatus != targetStatus) {
            List<Task> sourceColumnTasks = allTasks.stream()
                    .filter(t -> t.getStatus() == sourceStatus && !t.getId().equals(task.getId()))
                    .sorted(Comparator.comparingInt(Task::getPosition))
                    .collect(Collectors.toList());

            for (int i = 0; i < sourceColumnTasks.size(); i++) {
                Task t = sourceColumnTasks.get(i);
                t.setPosition(i);
                taskRepository.save(t);
            }
        }

        if (sourceStatus != targetStatus) {
            activityLogService.logActivity(
                    String.format("moved task '%s' from %s to %s", task.getTitle(), sourceStatus, targetStatus),
                    user,
                    task.getProject()
            );
        } else {
            activityLogService.logActivity(
                    String.format("reordered task '%s' inside %s column", task.getTitle(), targetStatus),
                    user,
                    task.getProject()
            );
        }

        return task;
    }

    public List<Task> getTasksByProject(Long projectId, User user) {
        projectService.getProjectById(projectId, user);
        return taskRepository.findByProjectIdOrderByPositionAsc(projectId);
    }

    @Transactional
    public Long deleteTask(Long taskId, User user) {
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found"));

        projectService.getProjectById(task.getProject().getId(), user);

        Long projectId = task.getProject().getId();

        activityLogService.logActivity(
                String.format("deleted task '%s'", task.getTitle()),
                user,
                task.getProject()
        );
        taskRepository.delete(task);

        List<Task> remainingTasks = taskRepository.findByProjectIdOrderByPositionAsc(task.getProject().getId()).stream()
                .filter(t -> t.getStatus() == task.getStatus())
                .sorted(Comparator.comparingInt(Task::getPosition))
                .collect(Collectors.toList());

        for (int i = 0; i < remainingTasks.size(); i++) {
            Task t = remainingTasks.get(i);
            t.setPosition(i);
            taskRepository.save(t);
        }

        return projectId;
    }

    public TaskDTO mapToDTO(Task task) {
        return TaskDTO.builder()
                .id(task.getId())
                .title(task.getTitle())
                .description(task.getDescription())
                .status(task.getStatus())
                .priority(task.getPriority())
                .position(task.getPosition())
                .projectId(task.getProject().getId())
                .assigneeId(task.getAssignee() != null ? task.getAssignee().getId() : null)
                .assigneeName(task.getAssignee() != null ? task.getAssignee().getFullName() : null)
                .assigneeEmail(task.getAssignee() != null ? task.getAssignee().getEmail() : null)
                .creatorId(task.getCreator().getId())
                .creatorName(task.getCreator().getFullName())
                .dueDate(task.getDueDate())
                .createdAt(task.getCreatedAt())
                .updatedAt(task.getUpdatedAt())
                .build();
    }
}
