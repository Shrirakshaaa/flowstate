package com.flowstate.api.comment;

import com.flowstate.api.user.User;
import com.flowstate.api.websocket.BoardEvent;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/comments")
@RequiredArgsConstructor
public class TaskCommentController {

    private final TaskCommentService commentService;
    private final SimpMessagingTemplate messagingTemplate;

    @PostMapping
    public ResponseEntity<TaskCommentDTO> addComment(
            @Valid @RequestBody CommentRequest request,
            @AuthenticationPrincipal User currentUser) {
        TaskComment comment = commentService.addComment(request, currentUser);
        TaskCommentDTO commentDTO = commentService.mapToDTO(comment);
        
        // Broadcast WebSocket event
        messagingTemplate.convertAndSend("/topic/project/" + comment.getTask().getProject().getId(), 
                new BoardEvent("COMMENT_ADDED", commentDTO));
        
        return ResponseEntity.ok(commentDTO);
    }

    @GetMapping("/task/{taskId}")
    public ResponseEntity<List<TaskCommentDTO>> getCommentsByTask(
            @PathVariable Long taskId,
            @AuthenticationPrincipal User currentUser) {
        List<TaskCommentDTO> comments = commentService.getCommentsForTask(taskId, currentUser)
                .stream()
                .map(commentService::mapToDTO)
                .collect(Collectors.toList());
        return ResponseEntity.ok(comments);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteComment(
            @PathVariable Long id,
            @AuthenticationPrincipal User currentUser) {
        Long projectId = commentService.deleteComment(id, currentUser);
        
        // Broadcast WebSocket event
        messagingTemplate.convertAndSend("/topic/project/" + projectId, 
                new BoardEvent("COMMENT_DELETED", id));
        
        return ResponseEntity.noContent().build();
    }
}
