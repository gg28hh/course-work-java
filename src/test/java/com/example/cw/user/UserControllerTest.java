package com.example.cw.user;

import com.example.cw.exceptions.UserAlreadyExistsException;
import com.example.cw.exceptions.UserNotFoundException;
import com.example.cw.user.model.CreateUserRequest;
import com.example.cw.user.model.UpdateUserRequest;
import com.example.cw.user.model.UserResponse;
import com.example.cw.user.services.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(UserController.class)
class UserControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private UserService userService;

    @Test
    void shouldCreateUserAndReturnCreatedResponse() throws Exception {
        UserResponse response = response(1, "Ada", "Lovelace", "ada@example.com");
        when(userService.createUser(new CreateUserRequest(
                "Ada",
                "Lovelace",
                "ADA@EXAMPLE.COM"
        ))).thenReturn(response);

        mockMvc.perform(post("/users")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "firstName": "Ada",
                                  "lastName": "Lovelace",
                                  "email": " ADA@EXAMPLE.COM "
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.email").value("ada@example.com"))
                .andExpect(jsonPath("$.createdAt").exists());
    }

    @Test
    void shouldReturnAllUsers() throws Exception {
        when(userService.getAllUsers()).thenReturn(List.of(
                response(1, "Ada", "Lovelace", "ada@example.com")
        ));

        mockMvc.perform(get("/users"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].firstName").value("Ada"))
                .andExpect(jsonPath("$[0].email").value("ada@example.com"));
    }

    @Test
    void shouldReturnUserById() throws Exception {
        when(userService.getUserById(1))
                .thenReturn(response(1, "Ada", "Lovelace", "ada@example.com"));

        mockMvc.perform(get("/users/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.lastName").value("Lovelace"));
    }

    @Test
    void shouldUpdateUser() throws Exception {
        UserResponse response = response(
                1,
                "Augusta",
                "King",
                "augusta@example.com"
        );
        when(userService.updateUser(
                1,
                new UpdateUserRequest(
                        "Augusta",
                        "King",
                        "augusta@example.com"
                )
        )).thenReturn(response);

        mockMvc.perform(put("/users/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "firstName": "Augusta",
                                  "lastName": "King",
                                  "email": "augusta@example.com"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.firstName").value("Augusta"))
                .andExpect(jsonPath("$.email").value("augusta@example.com"));
    }

    @Test
    void shouldRejectInvalidEmailAndMissingRequiredFields() throws Exception {
        mockMvc.perform(post("/users")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "firstName": "Ada",
                                  "lastName": "Lovelace",
                                  "email": "not-an-email"
                                }
                                """))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/users")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "ada@example.com"
                                }
                                """))
                .andExpect(status().isBadRequest());

        mockMvc.perform(put("/users/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "firstName": "Ada",
                                  "lastName": "Lovelace",
                                  "email": "not-an-email"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Bad Request"))
                .andExpect(jsonPath("$.message")
                        .value("Request validation failed."))
                .andExpect(jsonPath("$.path").value("/users/1"))
                .andExpect(jsonPath("$.fieldErrors.email").isArray());

        verifyNoInteractions(userService);
    }

    @Test
    void shouldReportNestedBodyAndPathParameterValidationErrors() throws Exception {
        mockMvc.perform(put("/users/0")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "firstName": "",
                                  "lastName": "",
                                  "email": "invalid"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.id").isArray())
                .andExpect(jsonPath("$.fieldErrors.firstName").isArray())
                .andExpect(jsonPath("$.fieldErrors.lastName").isArray())
                .andExpect(jsonPath("$.fieldErrors.email").isArray());

        verifyNoInteractions(userService);
    }

    @Test
    void shouldMapInvalidIdsMalformedJsonAndUnsupportedRequests() throws Exception {
        mockMvc.perform(get("/users/0"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.path").value("/users/0"));

        mockMvc.perform(get("/users/not-a-number"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message")
                        .value("Parameter 'id' must be a valid Integer."));

        mockMvc.perform(post("/users")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message")
                        .value("Request body is malformed or contains an unsupported value."));

        mockMvc.perform(post("/users/1"))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(header().exists("Allow"))
                .andExpect(jsonPath("$.status").value(405));

        mockMvc.perform(post("/users")
                        .contentType(MediaType.TEXT_PLAIN)
                        .content("not json"))
                .andExpect(status().isUnsupportedMediaType())
                .andExpect(header().exists("Accept"))
                .andExpect(jsonPath("$.status").value(415));

        verifyNoInteractions(userService);
    }

    @Test
    void shouldSanitizeUnexpectedErrorsAndPreserveFrameworkClientStatuses()
            throws Exception {
        when(userService.getAllUsers())
                .thenThrow(new IllegalStateException(
                        "database password must not be exposed"));

        mockMvc.perform(get("/users"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.status").value(500))
                .andExpect(jsonPath("$.message")
                        .value("An unexpected error occurred."))
                .andExpect(jsonPath("$.fieldErrors").isMap());

        when(userService.getUserById(400))
                .thenThrow(new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "sensitive framework detail"));

        mockMvc.perform(get("/users/400"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message")
                        .value("The request could not be processed."));
    }

    @Test
    void shouldMapMissingAndDuplicateUsersToExpectedStatuses() throws Exception {
        when(userService.getUserById(404))
                .thenThrow(new UserNotFoundException());
        when(userService.createUser(any(CreateUserRequest.class)))
                .thenThrow(new UserAlreadyExistsException());

        mockMvc.perform(get("/users/404"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("User Not Found!"));

        mockMvc.perform(post("/users")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "firstName": "Ada",
                                  "lastName": "Lovelace",
                                  "email": "ada@example.com"
                                }
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message")
                        .value("User email already exists!"));
    }

    private static UserResponse response(
            Integer id,
            String firstName,
            String lastName,
            String email
    ) {
        return new UserResponse(
                id,
                firstName,
                lastName,
                email,
                LocalDateTime.of(2026, 1, 1, 12, 0)
        );
    }
}
