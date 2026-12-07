package com.example.cw.exceptions;

import com.example.cw.product.model.ErrorResponse;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.server.ResponseStatusException;

import java.sql.SQLException;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void mapsRecognizedUniqueConstraintViolationToConflict() {
        DataIntegrityViolationException exception =
                new DataIntegrityViolationException(
                        "database detail",
                        new SQLException("duplicate", "23000", 1062));

        ResponseEntity<ErrorResponse> response =
                handler.handleDataIntegrityViolation(exception, request());

        assertEquals(HttpStatus.CONFLICT, response.getStatusCode());
        assertEquals(
                "The request conflicts with existing data.",
                response.getBody().getMessage());
    }

    @Test
    void keepsUnknownDatabaseIntegrityFailuresAsSanitizedServerErrors() {
        DataIntegrityViolationException exception =
                new DataIntegrityViolationException(
                        "database password",
                        new SQLException("private database detail", "23000", 1048));

        ResponseEntity<ErrorResponse> response =
                handler.handleDataIntegrityViolation(exception, request());

        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, response.getStatusCode());
        assertEquals(
                "An unexpected error occurred.",
                response.getBody().getMessage());
    }

    @Test
    void preservesFrameworkClientErrorStatusWithoutExposingItsDetail() {
        ResponseStatusException exception = new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "private framework detail");

        ResponseEntity<ErrorResponse> response =
                handler.handleUnexpectedException(exception, request());

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertEquals(
                "The request could not be processed.",
                response.getBody().getMessage());
    }

    @Test
    void sanitizesUnexpectedServerErrors() {
        ResponseEntity<ErrorResponse> response =
                handler.handleUnexpectedException(
                        new IllegalStateException("SQL password=secret"),
                        request());

        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, response.getStatusCode());
        assertEquals(
                "An unexpected error occurred.",
                response.getBody().getMessage());
    }

    @Test
    void mapsControllerReturnValueValidationToServerError() {
        HandlerMethodValidationException exception =
                mock(HandlerMethodValidationException.class);
        when(exception.isForReturnValue()).thenReturn(true);

        ResponseEntity<ErrorResponse> response =
                handler.handleHandlerMethodValidation(exception, request());

        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, response.getStatusCode());
        assertEquals(
                "An unexpected error occurred.",
                response.getBody().getMessage());
    }

    private MockHttpServletRequest request() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRequestURI("/test");
        return request;
    }
}
