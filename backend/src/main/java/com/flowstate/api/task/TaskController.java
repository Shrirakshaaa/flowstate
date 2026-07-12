package com.flowstate.api.task;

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
@RequestMapping("/api/tasks")
@RequiredArgsConstructor
public class TaskController {

    private final TaskService taskService;
    private final SimpMessagingTemplate messagingTemplate;

    @PostMapping
    public ResponseEntity<TaskDTO> createTask(
            @Valid @RequestBody TaskRequest request,
            @AuthenticationPrincipal User currentUser) {
        Task task = taskService.createTask(request, currentUser);
        TaskDTO taskDTO = taskService.mapToDTO(task);
        
        // Broadcast WebSocket event
        messagingTemplate.convertAndSend("/topic/project/" + taskDTO.getProjectId(), 
                new BoardEvent("TASK_CREATED", taskDTO));
        
        return ResponseEntity.ok(taskDTO);
    }

    @GetMapping("/project/{projectId}")
    public ResponseEntity<List<TaskDTO>> getTasksByProject(
            @PathVariable Long projectId,
            @AuthenticationPrincipal User currentUser) {
        List<TaskDTO> tasks = taskService.getTasksByProject(projectId, currentUser)
                .stream()
                .map(taskService::mapToDTO)
                .collect(Collectors.toList());
        return ResponseEntity.ok(tasks);
    }

    @PutMapping("/{id}")
    public ResponseEntity<TaskDTO> updateTask(
            @PathVariable Long id,
            @Valid @RequestBody TaskRequest request,
            @AuthenticationPrincipal User currentUser) {
        Task task = taskService.updateTask(id, request, currentUser);
        TaskDTO taskDTO = taskService.mapToDTO(task);
        
        // Broadcast WebSocket event
        messagingTemplate.convertAndSend("/topic/project/" + taskDTO.getProjectId(), 
                new BoardEvent("TASK_UPDATED", taskDTO));
        
        return ResponseEntity.ok(taskDTO);
    }

    @PatchMapping("/{id}/position")
    public ResponseEntity<TaskDTO> updateTaskPosition(
            @PathVariable Long id,
            @Valid @RequestBody TaskStatusPositionRequest request,
            @AuthenticationPrincipal User currentUser) {
        Task task = taskService.updateTaskStatusAndPosition(id, request, currentUser);
        TaskDTO taskDTO = taskService.mapToDTO(task);
        
        // Broadcast WebSocket event
        messagingTemplate.convertAndSend("/topic/project/" + taskDTO.getProjectId(), 
                new BoardEvent("TASK_MOVED", taskDTO));
        
        return ResponseEntity.ok(taskDTO);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTask(
            @PathVariable Long id,
            @AuthenticationPrincipal User currentUser) {
        Long projectId = taskService.deleteTask(id, currentUser);
        
        // Broadcast WebSocket event
        messagingTemplate.convertAndSend("/topic/project/" + projectId, 
                new BoardEvent("TASK_DELETED", id));
        
        return ResponseEntity.noContent().build();
    }
}
