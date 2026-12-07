package com.example.cw.user.model;

import java.time.LocalDateTime;

public record UserResponse(
        Integer id,
        String firstName,
        String lastName,
        String email,
        LocalDateTime createdAt
) {
}
