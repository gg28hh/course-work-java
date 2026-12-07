package com.example.cw.order;

import com.example.cw.order.model.CheckoutOrderCommand;
import com.example.cw.order.model.OrderDTO;
import com.example.cw.order.model.OrderStatus;
import com.example.cw.order.model.UpdateOrderStatusCommand;
import com.example.cw.order.services.CheckoutOrderService;
import com.example.cw.order.services.GetOrderService;
import com.example.cw.order.services.GetOrdersService;
import com.example.cw.order.services.UpdateOrderStatusService;
import com.example.cw.product.model.ErrorResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
@Tag(name = "Orders", description = "Checkout carts, retrieve orders, and manage order status.")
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
    @Operation(
            summary = "Checkout a user's cart",
            description = "Creates an order from the user's active cart and reduces product stock.",
            requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(
                    description = "The numeric ID of the user whose cart should be checked out.",
                    required = true,
                    content = @Content(
                            mediaType = "application/json",
                            examples = @ExampleObject(
                                    name = "Checkout",
                                    value = """
                                            {
                                              "userId": 1
                                            }
                                            """
                            )
                    )
            )
    )
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Order created.",
                    content = @Content(schema = @Schema(implementation = OrderDTO.class))),
            @ApiResponse(responseCode = "400", description = "Invalid user ID, empty cart, or unavailable stock.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "404", description = "User, active cart, or product not found. Missing-cart responses may have an empty body.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "409", description = "A recognized database constraint conflict.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "500", description = "Unexpected server error.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<OrderDTO> checkout(
            @Valid @RequestBody CheckoutRequest request) {

        CheckoutOrderCommand command = new CheckoutOrderCommand(
                request.userId()
        );

        return checkoutOrderService.execute(command);
    }

    @GetMapping
    @Operation(summary = "List a user's orders", description = "Returns all orders associated with the specified user ID.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Orders returned.",
                    content = @Content(array = @ArraySchema(schema = @Schema(implementation = OrderDTO.class)))),
            @ApiResponse(responseCode = "400", description = "The user ID is missing, invalid, or non-positive.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "404", description = "User not found.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "500", description = "Unexpected server error.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<List<OrderDTO>> getOrders(
            @Parameter(description = "Positive numeric user ID.", example = "1", required = true)
            @RequestParam @Positive Integer userId) {

        return getOrdersService.execute(userId);
    }

    @GetMapping("/{orderId}")
    @Operation(summary = "Get an order", description = "Retrieves an order by its ID.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Order found.",
                    content = @Content(schema = @Schema(implementation = OrderDTO.class))),
            @ApiResponse(responseCode = "400", description = "The order ID must be positive.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "404", description = "Order not found; this response may have an empty body.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "500", description = "Unexpected server error.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<OrderDTO> getOrder(
            @Parameter(description = "Positive numeric order ID.", example = "1")
            @PathVariable @Positive Integer orderId) {

        return getOrderService.execute(orderId);
    }

    @PatchMapping("/{orderId}/status")
    @Operation(
            summary = "Update an order's status",
            description = "Applies a valid order status transition. Cancellation restores stock.",
            requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(
                    description = "The target order status.",
                    required = true,
                    content = @Content(
                            mediaType = "application/json",
                            examples = @ExampleObject(
                                    name = "Update order status",
                                    value = """
                                            {
                                              "status": "CONFIRMED"
                                            }
                                            """
                            )
                    )
            )
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Order status updated.",
                    content = @Content(schema = @Schema(implementation = OrderDTO.class))),
            @ApiResponse(responseCode = "400", description = "Invalid status value or transition.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "404", description = "Order not found; this response may have an empty body.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "500", description = "Unexpected server error.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<OrderDTO> updateStatus(
            @Parameter(description = "Positive numeric order ID.", example = "1")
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
            @Schema(description = "Numeric ID of the user checking out.", example = "1", minimum = "1", requiredMode = Schema.RequiredMode.REQUIRED)
            Integer userId
    ) {
    }

    public record UpdateOrderStatusRequest(
            @NotNull(message = "Order status is required!")
            @Schema(description = "Target status; allowed values are PENDING, CONFIRMED, SHIPPED, DELIVERED, and CANCELLED.", example = "CONFIRMED", requiredMode = Schema.RequiredMode.REQUIRED)
            OrderStatus status
    ) {
    }
}