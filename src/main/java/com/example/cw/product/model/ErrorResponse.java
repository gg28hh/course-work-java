package com.example.cw.product.model;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Getter;

import java.time.Instant;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

@Getter
@Schema(description = "Standard API error response. Unexpected server details are intentionally sanitized.")
public class ErrorResponse {
    @Schema(description = "UTC timestamp when the error response was created.", example = "2026-12-07T19:30:00Z")
    private final Instant timestamp;
    @Schema(description = "HTTP status code.", example = "400")
    private final int status;
    @Schema(description = "HTTP reason phrase.", example = "Bad Request")
    private final String error;
    @Schema(description = "Safe client-facing error message.", example = "Request validation failed.")
    private final String message;
    @Schema(description = "Request path.", example = "/users")
    private final String path;
    @Schema(description = "Validation messages grouped by request field.", example = "{\"email\":[\"Email must be valid!\"]}")
    private final Map<String, List<String>> fieldErrors;

    public ErrorResponse(
            Instant timestamp,
            int status,
            String error,
            String message,
            String path,
            Map<String, List<String>> fieldErrors
    ) {
        this.timestamp = timestamp;
        this.status = status;
        this.error = error;
        this.message = message;
        this.path = path;
        Map<String, List<String>> copiedErrors = new TreeMap<>();
        fieldErrors.forEach((field, messages) ->
                copiedErrors.put(field, List.copyOf(messages)));
        this.fieldErrors = Collections.unmodifiableMap(copiedErrors);
    }
}
