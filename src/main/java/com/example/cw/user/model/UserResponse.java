package com.example.cw.user.model;

import io.swagger.v3.oas.annotations.media.Schema;
import java.time.LocalDateTime;

@Schema(description = "User data returned by the API.")
public record UserResponse(
        @Schema(description = "User ID.", example = "1")
        Integer id,
        @Schema(description = "User's first name.", example = "Ada")
        String firstName,
        @Schema(description = "User's last name.", example = "Lovelace")
        String lastName,
        @Schema(description = "Normalized email address.", example = "ada@example.com")
        String email,
        @Schema(description = "Creation time.")
        LocalDateTime createdAt
) {
}
