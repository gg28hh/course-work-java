package com.example.cw.order.services;

import com.example.cw.Query;
import com.example.cw.order.OrderRepository;
import com.example.cw.order.mapper.OrderMapper;
import com.example.cw.order.model.OrderDTO;
import com.example.cw.exceptions.UserNotFoundException;
import com.example.cw.user.UserRepository;

import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class GetOrdersService
        implements Query<Integer, List<OrderDTO>> {

    private final OrderRepository orderRepository;
    private final OrderMapper orderMapper;
    private final UserRepository userRepository;

    public GetOrdersService(
            OrderRepository orderRepository,
            OrderMapper orderMapper,
            UserRepository userRepository
    ) {
        this.orderRepository = orderRepository;
        this.orderMapper = orderMapper;
        this.userRepository = userRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public ResponseEntity<List<OrderDTO>> execute(Integer userId) {

        // 1. Validate user ID
        if (userId == null || userId <= 0) {
            throw new IllegalArgumentException(
                    "User ID must be positive"
            );
        }

        userRepository.findById(userId)
                .orElseThrow(UserNotFoundException::new);

        // 2. Find all orders belonging to the user
        List<OrderDTO> orders = orderRepository
                .findByUser_Id(userId)
                .stream()
                .map(orderMapper::toDTO)
                .toList();

        // 3. Return the orders
        return ResponseEntity.ok(orders);
    }
}