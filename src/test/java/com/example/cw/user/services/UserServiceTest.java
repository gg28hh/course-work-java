package com.example.cw.user.services;

import com.example.cw.exceptions.UserAlreadyExistsException;
import com.example.cw.exceptions.UserNotFoundException;
import com.example.cw.user.UserRepository;
import com.example.cw.user.mapper.UserMapper;
import com.example.cw.user.model.CreateUserRequest;
import com.example.cw.user.model.UpdateUserRequest;
import com.example.cw.user.model.User;
import com.example.cw.user.model.UserResponse;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private UserMapper userMapper;

    @InjectMocks
    private UserService userService;

    @Test
    void shouldCreateUserAndNormalizeEmail() {
        CreateUserRequest request = new CreateUserRequest(
                " Ada ",
                "Lovelace ",
                " ADA@EXAMPLE.COM "
        );
        UserResponse response = new UserResponse(
                1,
                "Ada",
                "Lovelace",
                "ada@example.com",
                LocalDateTime.of(2026, 1, 1, 12, 0)
        );

        when(userRepository.existsByEmail("ada@example.com"))
                .thenReturn(false);
        when(userRepository.save(any(User.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(userMapper.toResponse(any(User.class))).thenReturn(response);

        UserResponse result = userService.createUser(request);

        assertEquals(response, result);
        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(userCaptor.capture());
        assertEquals("Ada", userCaptor.getValue().getFirstName());
        assertEquals("Lovelace", userCaptor.getValue().getLastName());
        assertEquals("ada@example.com", userCaptor.getValue().getEmail());
    }

    @Test
    void shouldRejectDuplicateEmail() {
        when(userRepository.existsByEmail("ada@example.com"))
                .thenReturn(true);

        assertThrows(
                UserAlreadyExistsException.class,
                () -> userService.createUser(new CreateUserRequest(
                        "Ada",
                        "Lovelace",
                        "ADA@example.com"
                ))
        );

        verify(userRepository, never()).save(any(User.class));
        verifyNoInteractions(userMapper);
    }

    @Test
    void shouldReturnAllUsersAsResponses() {
        User user = user(1, "Ada", "Lovelace", "ada@example.com");
        UserResponse response = response(1, "Ada", "Lovelace", "ada@example.com");
        when(userRepository.findAll()).thenReturn(List.of(user));
        when(userMapper.toResponse(user)).thenReturn(response);

        assertEquals(List.of(response), userService.getAllUsers());
    }

    @Test
    void shouldReturnExistingUser() {
        User user = user(1, "Ada", "Lovelace", "ada@example.com");
        UserResponse response = response(1, "Ada", "Lovelace", "ada@example.com");
        when(userRepository.findById(1)).thenReturn(Optional.of(user));
        when(userMapper.toResponse(user)).thenReturn(response);

        assertEquals(response, userService.getUserById(1));
    }

    @Test
    void shouldRejectMissingUser() {
        when(userRepository.findById(404)).thenReturn(Optional.empty());

        assertThrows(
                UserNotFoundException.class,
                () -> userService.getUserById(404)
        );
    }

    @Test
    void shouldUpdateExistingUserAndNormalizeEmail() {
        User existing = user(1, "Ada", "Lovelace", "ada@example.com");
        UserResponse response = response(
                1,
                "Augusta",
                "King",
                "augusta@example.com"
        );
        when(userRepository.findById(1)).thenReturn(Optional.of(existing));
        when(userRepository.existsByEmailAndIdNot("augusta@example.com", 1))
                .thenReturn(false);
        when(userRepository.save(existing)).thenReturn(existing);
        when(userMapper.toResponse(existing)).thenReturn(response);

        UserResponse result = userService.updateUser(
                1,
                new UpdateUserRequest(
                        "Augusta",
                        "King",
                        "AUGUSTA@example.com"
                )
        );

        assertEquals(response, result);
        assertEquals("Augusta", existing.getFirstName());
        assertEquals("King", existing.getLastName());
        assertEquals("augusta@example.com", existing.getEmail());
    }

    @Test
    void shouldRejectEmailUsedByAnotherUserDuringUpdate() {
        User existing = user(1, "Ada", "Lovelace", "ada@example.com");
        when(userRepository.findById(1)).thenReturn(Optional.of(existing));
        when(userRepository.existsByEmailAndIdNot("grace@example.com", 1))
                .thenReturn(true);

        assertThrows(
                UserAlreadyExistsException.class,
                () -> userService.updateUser(
                        1,
                        new UpdateUserRequest(
                                "Grace",
                                "Hopper",
                                "GRACE@example.com"
                        )
                )
        );

        verify(userRepository, never()).save(any(User.class));
        verifyNoInteractions(userMapper);
    }

    @Test
    void shouldCheckWhetherUserExists() {
        when(userRepository.existsById(1)).thenReturn(true);

        assertTrue(userService.existsById(1));
    }

    private static User user(
            Integer id,
            String firstName,
            String lastName,
            String email
    ) {
        User user = new User();
        user.setId(id);
        user.setFirstName(firstName);
        user.setLastName(lastName);
        user.setEmail(email);
        return user;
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
