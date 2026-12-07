package com.example.cw.cart.services;

import com.example.cw.Command;
import com.example.cw.cart.CartItemRepository;
import com.example.cw.cart.CartRepository;
import com.example.cw.cart.mapper.CartMapper;
import com.example.cw.cart.model.Cart;
import com.example.cw.cart.model.CartDTO;
import com.example.cw.cart.model.CartItem;
import com.example.cw.cart.model.UpdateCartItemCommand;
import com.example.cw.exceptions.ProductNotFoundException;
import com.example.cw.exceptions.UserNotFoundException;
import com.example.cw.product.ProductRepository;
import com.example.cw.product.model.Product;
import com.example.cw.user.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UpdateCartItemService implements Command<UpdateCartItemCommand, CartDTO> {

    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;
    private final CartMapper cartMapper;
    private final UserRepository userRepository;

    public UpdateCartItemService(
            CartRepository cartRepository,
            CartItemRepository cartItemRepository,
            ProductRepository productRepository,
            CartMapper cartMapper,
            UserRepository userRepository) {

        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.productRepository = productRepository;
        this.cartMapper = cartMapper;
        this.userRepository = userRepository;
    }

    @Override
    @Transactional
    public ResponseEntity<CartDTO> execute(UpdateCartItemCommand command) {

        if (command == null
                || command.getUserId() == null
                || command.getUserId() <= 0
                || command.getProductId() == null
                || command.getProductId() <= 0
                || command.getQuantity() == null
                || command.getQuantity() <= 0) {

            throw new IllegalArgumentException(
                    "User ID, product ID and quantity must be positive"
            );
        }

        userRepository.findById(command.getUserId())
                .orElseThrow(UserNotFoundException::new);

        Cart cart = cartRepository.findByUser_Id(command.getUserId())
                .orElse(null);

        if (cart == null) {
            return ResponseEntity.notFound().build();
        }

        Product product = productRepository.findById(command.getProductId())
                .orElseThrow(ProductNotFoundException::new);

        CartItem cartItem = cartItemRepository
                .findByCartAndProduct(cart, product)
                .orElse(null);

        if (cartItem == null) {
            return ResponseEntity.notFound().build();
        }

        Integer availableStock = product.getStockQuantity();

        if (availableStock == null || command.getQuantity() > availableStock) {
            throw new IllegalArgumentException(
                    "Insufficient stock for product"
            );
        }

        cartItem.setQuantity(command.getQuantity());

        cartItemRepository.saveAndFlush(cartItem);

        return ResponseEntity.ok(cartMapper.toDTO(cart));
    }
}