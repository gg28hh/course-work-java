package com.example.cw.user.model;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateUserRequest(
        @NotBlank(message = "First name is required!")
        @Size(max = 100, message = "First name must be at most 100 characters!")
        @Schema(description = "User's first name.", example = "Ada", requiredMode = Schema.RequiredMode.REQUIRED)
        String firstName,

        @NotBlank(message = "Last name is required!")
        @Size(max = 100, message = "Last name must be at most 100 characters!")
        @Schema(description = "User's last name.", example = "Lovelace", requiredMode = Schema.RequiredMode.REQUIRED)
        String lastName,

        @NotBlank(message = "Email is required!")
        @Email(message = "Email must be valid!")
        @Size(max = 254, message = "Email must be at most 254 characters!")
        @Schema(description = "Unique email address; normalized to lowercase.", example = "ada@example.com", requiredMode = Schema.RequiredMode.REQUIRED)
        String email
) {
    public CreateUserRequest {
        if (email != null) {
            email = email.trim();
        }
    }
}
