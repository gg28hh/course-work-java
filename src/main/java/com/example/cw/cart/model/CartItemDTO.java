package com.example.cw.cart.model;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import java.math.BigDecimal;

@Data
@Schema(description = "A product line in a shopping cart.")
public class CartItemDTO {

    @Schema(description = "Cart item ID.", example = "1")
    private Integer id;

    @Schema(description = "Product ID.", example = "1")
    private Integer productId;

    @Schema(description = "Product name captured for display.", example = "Coursework Mug")
    private String productName;

    @Schema(description = "URL of the product image.")
    private String imageUrl;

    @Schema(description = "Price per unit.", example = "12.50")
    private BigDecimal unitPrice;

    @Schema(description = "Quantity requested.", example = "2", minimum = "1")
    private Integer quantity;

    @Schema(description = "Line subtotal.", example = "25.00")
    private BigDecimal subtotal;
}