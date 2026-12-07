package com.example.cw.cart;

import com.example.cw.cart.model.AddCartItemCommand;
import com.example.cw.cart.model.CartDTO;
import com.example.cw.cart.model.RemoveCartItemCommand;
import com.example.cw.cart.model.UpdateCartItemCommand;
import com.example.cw.cart.services.AddCartItemService;
import com.example.cw.cart.services.ClearCartService;
import com.example.cw.cart.services.GetCartService;
import com.example.cw.cart.services.RemoveCartItemService;
import com.example.cw.cart.services.UpdateCartItemService;
import com.example.cw.product.model.ErrorResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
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

@RestController
@RequestMapping("/api/cart")
@Tag(name = "Cart", description = "Manage a user's active shopping cart.")
public class CartController {

    private final GetCartService getCartService;
    private final AddCartItemService addCartItemService;
    private final UpdateCartItemService updateCartItemService;
    private final RemoveCartItemService removeCartItemService;
    private final ClearCartService clearCartService;

    public CartController(
            GetCartService getCartService,
            AddCartItemService addCartItemService,
            UpdateCartItemService updateCartItemService,
            RemoveCartItemService removeCartItemService,
            ClearCartService clearCartService) {

        this.getCartService = getCartService;
        this.addCartItemService = addCartItemService;
        this.updateCartItemService = updateCartItemService;
        this.removeCartItemService = removeCartItemService;
        this.clearCartService = clearCartService;
    }

    @GetMapping("/{userId}")
    @Operation(summary = "Get a user's cart", description = "Returns the active cart for the specified user.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Cart returned.",
                    content = @Content(schema = @Schema(implementation = CartDTO.class))),
            @ApiResponse(responseCode = "400", description = "The user ID must be positive.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "404", description = "User not found or no active cart exists. A missing cart may return an empty body.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "500", description = "Unexpected server error.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<CartDTO> getCart(
            @Parameter(description = "Positive numeric user ID.", example = "1")
            @PathVariable @Positive Integer userId) {

        return getCartService.execute(userId);
    }

    @PostMapping("/items")
    @Operation(
            summary = "Add a product to a cart",
            description = "Adds the requested quantity, creating the user's cart if needed.",
            requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(
                    description = "User, product, and positive quantity.",
                    required = true,
                    content = @Content(
                            mediaType = "application/json",
                            examples = @ExampleObject(
                                    name = "Add cart item",
                                    value = """
                                            {
                                              "userId": 1,
                                              "productId": 1,
                                              "quantity": 2
                                            }
                                            """
                            )
                    )
            )
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Cart updated.",
                    content = @Content(schema = @Schema(implementation = CartDTO.class))),
            @ApiResponse(responseCode = "400", description = "Invalid IDs or quantity, or insufficient stock.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "404", description = "User or product not found.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "409", description = "A recognized database constraint conflict.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "500", description = "Unexpected server error.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<CartDTO> addItem(
            @Valid @RequestBody CartItemRequest request) {

        AddCartItemCommand command = new AddCartItemCommand(
                request.userId(),
                request.productId(),
                request.quantity()
        );

        return addCartItemService.execute(command);
    }

    @PutMapping("/items")
    @Operation(
            summary = "Update cart item quantity",
            description = "Sets the cart line to the supplied positive quantity.",
            requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(
                    description = "Cart owner, product, and replacement quantity.",
                    required = true,
                    content = @Content(
                            mediaType = "application/json",
                            examples = @ExampleObject(
                                    name = "Update cart item",
                                    value = """
                                            {
                                              "userId": 1,
                                              "productId": 1,
                                              "quantity": 3
                                            }
                                            """
                            )
                    )
            )
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Cart item updated.",
                    content = @Content(schema = @Schema(implementation = CartDTO.class))),
            @ApiResponse(responseCode = "400", description = "Invalid IDs or quantity, or insufficient stock.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "404", description = "User, product, or cart item not found.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "500", description = "Unexpected server error.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<CartDTO> updateItem(
            @Valid @RequestBody CartItemRequest request) {

        UpdateCartItemCommand command = new UpdateCartItemCommand(
                request.userId(),
                request.productId(),
                request.quantity()
        );

        return updateCartItemService.execute(command);
    }

    @DeleteMapping("/items")
    @Operation(summary = "Remove a product from a cart", description = "Removes the specified product line from the user's cart.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Cart updated.",
                    content = @Content(schema = @Schema(implementation = CartDTO.class))),
            @ApiResponse(responseCode = "400", description = "Invalid or missing IDs.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "404", description = "User, cart, or product line not found.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "500", description = "Unexpected server error.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<CartDTO> removeItem(
            @Parameter(description = "Positive numeric user ID.", example = "1")
            @RequestParam @Positive Integer userId,
            @Parameter(description = "Positive product ID.", example = "1")
            @RequestParam @Positive Integer productId) {

        RemoveCartItemCommand command = new RemoveCartItemCommand(
                userId,
                productId
        );

        return removeCartItemService.execute(command);
    }

    @DeleteMapping("/{userId}/items")
    @Operation(summary = "Clear a cart", description = "Removes all items from the user's cart.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Cart cleared.",
                    content = @Content(schema = @Schema(implementation = CartDTO.class))),
            @ApiResponse(responseCode = "400", description = "The user ID must be positive.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "404", description = "User or cart not found.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "500", description = "Unexpected server error.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<CartDTO> clearCart(
            @Parameter(description = "Positive numeric user ID.", example = "1")
            @PathVariable @Positive Integer userId) {

        return clearCartService.execute(userId);
    }

    public record CartItemRequest(
            @NotNull(message = "User ID is required!")
            @Positive(message = "User ID must be positive!")
            @Schema(description = "Numeric ID of the cart owner.", example = "1", minimum = "1", requiredMode = Schema.RequiredMode.REQUIRED)
            Integer userId,
            @NotNull(message = "Product ID is required!")
            @Positive(message = "Product ID must be positive!")
            @Schema(description = "ID of an existing product.", example = "1", minimum = "1", requiredMode = Schema.RequiredMode.REQUIRED)
            Integer productId,
            @NotNull(message = "Quantity is required!")
            @Positive(message = "Quantity must be positive!")
            @Schema(description = "Positive quantity not exceeding available stock.", example = "2", minimum = "1", requiredMode = Schema.RequiredMode.REQUIRED)
            Integer quantity
    ) {
    }
}