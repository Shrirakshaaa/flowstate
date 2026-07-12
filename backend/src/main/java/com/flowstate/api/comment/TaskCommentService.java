package com.flowstate.api.comment;

import com.flowstate.api.activity.ActivityLogService;
import com.flowstate.api.exception.ResourceNotFoundException;
import com.flowstate.api.project.ProjectService;
import com.flowstate.api.task.Task;
import com.flowstate.api.task.TaskRepository;
import com.flowstate.api.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class TaskCommentService {

    private final TaskCommentRepository commentRepository;
    private final TaskRepository taskRepository;
    private final ProjectService projectService;
    private final ActivityLogService activityLogService;

    @Transactional
    public TaskComment addComment(CommentRequest request, User author) {
        Task task = taskRepository.findById(request.getTaskId())
                .orElseThrow(() -> new ResourceNotFoundException("Task not found"));

        projectService.getProjectById(task.getProject().getId(), author);

        TaskComment comment = TaskComment.builder()
                .content(request.getContent())
                .task(task)
                .author(author)
                .build();

        TaskComment savedComment = commentRepository.save(comment);

        activityLogService.logActivity(
                String.format("commented on task '%s': \"%s\"", task.getTitle(), 
                        request.getContent().length() > 30 ? request.getContent().substring(0, 27) + "..." : request.getContent()),
                author,
                task.getProject()
        );

        return savedComment;
    }

    public List<TaskComment> getCommentsForTask(Long taskId, User user) {
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found"));

        projectService.getProjectById(task.getProject().getId(), user);

        return commentRepository.findByTaskIdOrderByCreatedAtAsc(taskId);
    }

    @Transactional
    public Long deleteComment(Long commentId, User user) {
        TaskComment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("Comment not found"));

        if (!comment.getAuthor().getId().equals(user.getId()) && 
            !comment.getTask().getProject().getWorkspace().getOwner().getId().equals(user.getId())) {
            throw new AccessDeniedException("You are not allowed to delete this comment");
        }

        Long projectId = comment.getTask().getProject().getId();
        commentRepository.delete(comment);
        return projectId;
    }

    public TaskCommentDTO mapToDTO(TaskComment comment) {
        return TaskCommentDTO.builder()
                .id(comment.getId())
                .content(comment.getContent())
                .taskId(comment.getTask().getId())
                .authorId(comment.getAuthor().getId())
                .authorName(comment.getAuthor().getFullName())
                .createdAt(comment.getCreatedAt())
                .build();
    }
}
