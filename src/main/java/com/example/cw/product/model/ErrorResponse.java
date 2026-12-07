package com.example.cw.product.model;

import lombok.Getter;

import java.time.Instant;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

@Getter
public class ErrorResponse {
    private final Instant timestamp;
    private final int status;
    private final String error;
    private final String message;
    private final String path;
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
