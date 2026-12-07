package com.example.cw.order.model;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import java.math.BigDecimal;

@Data
@Schema(description = "A product snapshot included in an order.")
public class OrderItemDTO {

    @Schema(description = "Order item ID.", example = "1")
    private Integer id;

    @Schema(description = "Product ID.", example = "1")
    private Integer productId;

    @Schema(description = "Product name recorded at checkout.", example = "Coursework Mug")
    private String productName;

    @Schema(description = "Unit price recorded at checkout.", example = "12.50")
    private BigDecimal unitPrice;

    @Schema(description = "Purchased quantity.", example = "2", minimum = "1")
    private Integer quantity;

    @Schema(description = "Line subtotal.", example = "25.00")
    private BigDecimal subtotal;
}