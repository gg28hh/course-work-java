package com.example.cw.cart.services;

import com.example.cw.cart.CartRepository;
import com.example.cw.cart.mapper.CartMapper;
import com.example.cw.cart.model.Cart;
import com.example.cw.cart.model.CartDTO;
import com.example.cw.exceptions.UserNotFoundException;
import com.example.cw.user.UserRepository;
import com.example.cw.user.model.User;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class GetCartServiceTest {

    @Mock
    private CartRepository cartRepository;

    @Mock
    private CartMapper cartMapper;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private GetCartService getCartService;

    @BeforeEach
    void provideExistingUserByDefault() {
        lenient().when(userRepository.findById(anyInt()))
                .thenAnswer(invocation -> Optional.of(createUser(invocation.getArgument(0))));
    }

    private User createUser(Integer id) {
        User user = new User();
        user.setId(id);
        return user;
    }

    @Test
    void returnsCartWhenExists() {

        Integer userId = 7;

        Cart cart = new Cart(createUser(userId));
        CartDTO dto = new CartDTO();
        dto.setUserId(userId);

        when(cartRepository.findByUser_Id(userId))
                .thenReturn(Optional.of(cart));

        when(cartMapper.toDTO(cart))
                .thenReturn(dto);

        ResponseEntity<CartDTO> response =
                getCartService.execute(userId);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertSame(dto, response.getBody());

        verify(userRepository).findById(userId);
        verify(cartRepository).findByUser_Id(userId);
        verify(cartMapper).toDTO(cart);
    }

    @Test
    void returnsNotFoundWhenCartDoesNotExist() {

        Integer userId = 7;

        when(cartRepository.findByUser_Id(userId))
                .thenReturn(Optional.empty());

        ResponseEntity<CartDTO> response =
                getCartService.execute(userId);

        assertEquals(HttpStatus.NOT_FOUND, response.getStatusCode());
        assertNull(response.getBody());

        verifyNoInteractions(cartMapper);
    }

    @Test
    void rejectsNonexistentUser() {

        when(userRepository.findById(7)).thenReturn(Optional.empty());

        assertThrows(
                UserNotFoundException.class,
                () -> getCartService.execute(7)
        );

        verifyNoInteractions(cartRepository, cartMapper);
    }

    @Test
    void rejectsInvalidUserId() {

        assertThrows(
                IllegalArgumentException.class,
                () -> getCartService.execute(0)
        );

        verifyNoInteractions(cartRepository, cartMapper);
    }
}