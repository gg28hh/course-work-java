package com.example.cw.order.model;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Data
@Schema(description = "An order returned by the API.")
public class OrderDTO {

    @Schema(description = "Order ID.", example = "1")
    private Integer id;

    @Schema(description = "Numeric ID of the user who placed the order.", example = "1")
    private Integer userId;

    @Schema(description = "Current order lifecycle status.", example = "PENDING")
    private OrderStatus status;

    @Schema(description = "Total order price.", example = "25.00")
    private BigDecimal totalPrice;

    @Schema(description = "Order creation time.")
    private LocalDateTime createdAt;

    @Schema(description = "Order line snapshots.")
    private List<OrderItemDTO> items = new ArrayList<>();
}