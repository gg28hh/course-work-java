package com.example.cw.cart.model;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Data
@Schema(description = "A user's active shopping cart.")
public class CartDTO {

    @Schema(description = "Cart ID.", example = "1")
    private Integer id;

    @Schema(description = "Numeric ID of the cart owner.", example = "1")
    private Integer userId;

    @Schema(description = "Items currently in the cart.")
    private List<CartItemDTO> items = new ArrayList<>();

    @Schema(description = "Total value of the cart.", example = "25.00")
    private BigDecimal totalPrice = BigDecimal.ZERO;
}