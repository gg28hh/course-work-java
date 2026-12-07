package com.example.cw.exceptions;

import com.example.cw.product.model.ErrorResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.MessageSourceResolvable;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.validation.method.ParameterErrors;
import org.springframework.validation.method.ParameterValidationResult;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.NoHandlerFoundException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.sql.SQLException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger LOGGER =
            LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(ProductNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleProductNotFound(
            ProductNotFoundException exception,
            HttpServletRequest request) {
        return response(
                HttpStatus.NOT_FOUND,
                exception.getMessage(),
                request
        );
    }

    @ExceptionHandler(CategoryNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleCategoryNotFound(
            CategoryNotFoundException exception,
            HttpServletRequest request) {
        return response(
                HttpStatus.NOT_FOUND,
                exception.getMessage(),
                request
        );
    }

    @ExceptionHandler(UserNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleUserNotFound(
            UserNotFoundException exception,
            HttpServletRequest request) {
        return response(
                HttpStatus.NOT_FOUND,
                exception.getMessage(),
                request
        );
    }

    @ExceptionHandler({
            CategoryAlreadyExistsException.class,
            UserAlreadyExistsException.class
    })
    public ResponseEntity<ErrorResponse> handleAlreadyExists(
            RuntimeException exception,
            HttpServletRequest request) {
        return response(
                HttpStatus.CONFLICT,
                exception.getMessage(),
                request
        );
    }

    @ExceptionHandler(ProductNotValidException.class)
    public ResponseEntity<ErrorResponse> handleProductNotValid(
            ProductNotValidException exception,
            HttpServletRequest request) {
        return response(
                HttpStatus.BAD_REQUEST,
                exception.getMessage(),
                request
        );
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ErrorResponse> handleIllegalArgument(
            IllegalArgumentException exception,
            HttpServletRequest request) {
        return response(
                HttpStatus.BAD_REQUEST,
                exception.getMessage(),
                request
        );
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleMethodArgumentNotValid(
            MethodArgumentNotValidException exception,
            HttpServletRequest request) {
        return response(
                HttpStatus.BAD_REQUEST,
                "Request validation failed.",
                request,
                fieldErrors(exception.getBindingResult().getFieldErrors())
        );
    }

    @ExceptionHandler(HandlerMethodValidationException.class)
    public ResponseEntity<ErrorResponse> handleHandlerMethodValidation(
            HandlerMethodValidationException exception,
            HttpServletRequest request) {
        if (exception.isForReturnValue()) {
            LOGGER.error(
                    "Controller return value validation failed for request path {}",
                    request.getRequestURI(),
                    exception
            );
            return internalServerError(request);
        }

        Map<String, List<String>> errors = new TreeMap<>();
        exception.getParameterValidationResults().forEach(result -> {
            String parameterName =
                    result.getMethodParameter().getParameterName();
            if (parameterName == null) {
                parameterName = "request";
            }

            if (result instanceof ParameterErrors parameterErrors) {
                fieldErrors(parameterErrors.getFieldErrors()).forEach(
                        (field, messages) -> errors
                                .computeIfAbsent(field, ignored -> new ArrayList<>())
                                .addAll(messages)
                );
                List<String> globalMessages =
                        parameterErrors.getGlobalErrors().stream()
                                .map(this::defaultMessage)
                                .toList();
                if (!globalMessages.isEmpty()) {
                    errors.computeIfAbsent(
                                    parameterName,
                                    ignored -> new ArrayList<>())
                            .addAll(globalMessages);
                }
            } else {
                List<String> messages = result.getResolvableErrors().stream()
                        .map(this::defaultMessage)
                        .toList();
                errors.computeIfAbsent(
                                parameterName,
                                ignored -> new ArrayList<>())
                        .addAll(messages);
            }
        });
        return response(
                HttpStatus.BAD_REQUEST,
                "Request validation failed.",
                request,
                errors
        );
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ErrorResponse> handleConstraintViolation(
            ConstraintViolationException exception,
            HttpServletRequest request) {
        Map<String, List<String>> errors = exception.getConstraintViolations()
                .stream()
                .collect(Collectors.groupingBy(
                        violation -> fieldName(violation),
                        TreeMap::new,
                        Collectors.mapping(
                                ConstraintViolation::getMessage,
                                Collectors.toList()
                        )
                ));
        return response(
                HttpStatus.BAD_REQUEST,
                "Request validation failed.",
                request,
                errors
        );
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ErrorResponse> handleTypeMismatch(
            MethodArgumentTypeMismatchException exception,
            HttpServletRequest request) {
        String expectedType = exception.getRequiredType() == null
                ? "the required type"
                : exception.getRequiredType().getSimpleName();
        return response(
                HttpStatus.BAD_REQUEST,
                "Parameter '" + exception.getName()
                        + "' must be a valid " + expectedType + ".",
                request
        );
    }

    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<ErrorResponse> handleMissingRequestParameter(
            MissingServletRequestParameterException exception,
            HttpServletRequest request) {
        return response(
                HttpStatus.BAD_REQUEST,
                "Required request parameter '"
                        + exception.getParameterName() + "' is missing.",
                request
        );
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponse> handleUnreadableMessage(
            HttpMessageNotReadableException exception,
            HttpServletRequest request) {
        return response(
                HttpStatus.BAD_REQUEST,
                "Request body is malformed or contains an unsupported value.",
                request
        );
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ErrorResponse> handleMethodNotSupported(
            HttpRequestMethodNotSupportedException exception,
            HttpServletRequest request) {
        HttpHeaders headers = new HttpHeaders();
        if (exception.getSupportedHttpMethods() != null) {
            headers.setAllow(exception.getSupportedHttpMethods());
        }
        return response(
                HttpStatus.METHOD_NOT_ALLOWED,
                "HTTP method is not supported for this endpoint.",
                request,
                Map.of(),
                headers
        );
    }

    @ExceptionHandler(HttpMediaTypeNotSupportedException.class)
    public ResponseEntity<ErrorResponse> handleMediaTypeNotSupported(
            HttpMediaTypeNotSupportedException exception,
            HttpServletRequest request) {
        HttpHeaders headers = new HttpHeaders();
        headers.setAccept(exception.getSupportedMediaTypes());
        return response(
                HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                "Content type is not supported for this endpoint.",
                request,
                Map.of(),
                headers
        );
    }

    @ExceptionHandler({
            NoHandlerFoundException.class,
            NoResourceFoundException.class
    })
    public ResponseEntity<ErrorResponse> handleRouteNotFound(
            Exception exception,
            HttpServletRequest request) {
        return response(
                HttpStatus.NOT_FOUND,
                "The requested resource was not found.",
                request
        );
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponse> handleDataIntegrityViolation(
            DataIntegrityViolationException exception,
            HttpServletRequest request) {
        if (isRecognizedConflict(exception)) {
            LOGGER.warn(
                    "Database constraint conflict for request path {}",
                    request.getRequestURI()
            );
            return response(
                    HttpStatus.CONFLICT,
                    "The request conflicts with existing data.",
                    request
            );
        }

        LOGGER.error(
                "Unexpected data integrity failure for request path {}",
                request.getRequestURI(),
                exception
        );
        return internalServerError(request);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleUnexpectedException(
            Exception exception,
            HttpServletRequest request) {
        if (exception instanceof org.springframework.web.ErrorResponse springError) {
            HttpStatusCode status = springError.getStatusCode();
            String message = status.is4xxClientError()
                    ? "The request could not be processed."
                    : "An unexpected error occurred.";
            return response(
                    status,
                    message,
                    request,
                    Map.of(),
                    springError.getHeaders()
            );
        }

        LOGGER.error(
                "Unhandled exception for request path {}",
                request.getRequestURI(),
                exception
        );
        return internalServerError(request);
    }

    private ResponseEntity<ErrorResponse> response(
            HttpStatusCode status,
            String message,
            HttpServletRequest request) {
        return response(status, message, request, Map.of(), new HttpHeaders());
    }

    private ResponseEntity<ErrorResponse> response(
            HttpStatusCode status,
            String message,
            HttpServletRequest request,
            Map<String, List<String>> fieldErrors) {
        return response(status, message, request, fieldErrors, new HttpHeaders());
    }

    private ResponseEntity<ErrorResponse> response(
            HttpStatusCode status,
            String message,
            HttpServletRequest request,
            Map<String, List<String>> fieldErrors,
            HttpHeaders headers) {
        HttpStatus resolvedStatus = HttpStatus.resolve(status.value());
        ErrorResponse body = new ErrorResponse(
                Instant.now(),
                status.value(),
                resolvedStatus == null
                        ? "HTTP Error"
                        : resolvedStatus.getReasonPhrase(),
                message,
                request.getRequestURI(),
                fieldErrors
        );
        return ResponseEntity.status(status)
                .headers(headers)
                .body(body);
    }

    private ResponseEntity<ErrorResponse> internalServerError(
            HttpServletRequest request) {
        return response(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "An unexpected error occurred.",
                request
        );
    }

    private Map<String, List<String>> fieldErrors(List<FieldError> errors) {
        return errors.stream()
                .collect(Collectors.groupingBy(
                        FieldError::getField,
                        TreeMap::new,
                        Collectors.mapping(
                                error -> error.getDefaultMessage() == null
                                        ? "Invalid value."
                                        : error.getDefaultMessage(),
                                Collectors.toList()
                        )
                ));
    }

    private String defaultMessage(MessageSourceResolvable error) {
        String message = error.getDefaultMessage();
        return message == null ? "Invalid value." : message;
    }

    private String fieldName(ConstraintViolation<?> violation) {
        String propertyPath = violation.getPropertyPath().toString();
        int separator = propertyPath.lastIndexOf('.');
        return separator < 0
                ? propertyPath
                : propertyPath.substring(separator + 1);
    }

    private boolean isRecognizedConflict(Throwable exception) {
        for (Throwable cause = exception;
             cause != null;
             cause = cause.getCause()) {
            if (cause instanceof SQLException sqlException) {
                int errorCode = sqlException.getErrorCode();
                String sqlState = sqlException.getSQLState();
                if (errorCode == 1062
                        || errorCode == 1451
                        || errorCode == 1452
                        || "23505".equals(sqlState)
                        || "23503".equals(sqlState)) {
                    return true;
                }
            }
        }
        return false;
    }
}
