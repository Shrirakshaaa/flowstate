package com.flowstate.api.task;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class TaskStatusPositionRequest {
    @NotNull(message = "Status is required")
    private TaskStatus status;

    @NotNull(message = "Position is required")
    private Integer position;
}
