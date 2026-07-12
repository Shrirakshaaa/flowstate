package com.flowstate.api.comment;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CommentRequest {
    @NotBlank(message = "Comment content cannot be empty")
    private String content;

    @NotNull(message = "Task ID is required")
    private Long taskId;
}
