package com.example.cw.order;

import com.example.cw.order.model.CheckoutOrderCommand;
import com.example.cw.order.model.OrderDTO;
import com.example.cw.order.model.OrderStatus;
import com.example.cw.order.model.UpdateOrderStatusCommand;
import com.example.cw.order.services.CheckoutOrderService;
import com.example.cw.order.services.GetOrderService;
import com.example.cw.order.services.GetOrdersService;
import com.example.cw.order.services.UpdateOrderStatusService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final CheckoutOrderService checkoutOrderService;
    private final GetOrdersService getOrdersService;
    private final GetOrderService getOrderService;
    private final UpdateOrderStatusService updateOrderStatusService;

    public OrderController(
            CheckoutOrderService checkoutOrderService,
            GetOrdersService getOrdersService,
            GetOrderService getOrderService,
            UpdateOrderStatusService updateOrderStatusService) {

        this.checkoutOrderService = checkoutOrderService;
        this.getOrdersService = getOrdersService;
        this.getOrderService = getOrderService;
        this.updateOrderStatusService = updateOrderStatusService;
    }

    @PostMapping("/checkout")
    public ResponseEntity<OrderDTO> checkout(
            @Valid @RequestBody CheckoutRequest request) {

        CheckoutOrderCommand command = new CheckoutOrderCommand(
                request.userId()
        );

        return checkoutOrderService.execute(command);
    }

    @GetMapping
    public ResponseEntity<List<OrderDTO>> getOrders(
            @RequestParam @Positive Integer userId) {

        return getOrdersService.execute(userId);
    }

    @GetMapping("/{orderId}")
    public ResponseEntity<OrderDTO> getOrder(
            @PathVariable @Positive Integer orderId) {

        return getOrderService.execute(orderId);
    }

    @PatchMapping("/{orderId}/status")
    public ResponseEntity<OrderDTO> updateStatus(
            @PathVariable @Positive Integer orderId,
            @Valid @RequestBody UpdateOrderStatusRequest request) {

        UpdateOrderStatusCommand command =
                new UpdateOrderStatusCommand(
                        orderId,
                        request.status()
                );

        return updateOrderStatusService.execute(command);
    }

    public record CheckoutRequest(
            @NotNull(message = "User ID is required!")
            @Positive(message = "User ID must be positive!")
            Integer userId
    ) {
    }

    public record UpdateOrderStatusRequest(
            @NotNull(message = "Order status is required!")
            OrderStatus status
    ) {
    }
}