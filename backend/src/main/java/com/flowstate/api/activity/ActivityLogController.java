package com.flowstate.api.activity;

import com.flowstate.api.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/activities")
@RequiredArgsConstructor
public class ActivityLogController {

    private final ActivityLogService activityLogService;

    @GetMapping("/project/{projectId}")
    public ResponseEntity<List<ActivityLogDTO>> getActivitiesByProject(
            @PathVariable Long projectId,
            @AuthenticationPrincipal User currentUser) {
        List<ActivityLogDTO> logs = activityLogService.getLogsByProject(projectId, currentUser)
                .stream()
                .map(activityLogService::mapToDTO)
                .collect(Collectors.toList());
        return ResponseEntity.ok(logs);
    }
}
