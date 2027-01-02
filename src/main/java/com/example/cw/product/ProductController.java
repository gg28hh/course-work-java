package com.example.cw.product;

import com.example.cw.product.model.*;
import com.example.cw.product.services.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;

@RestController
@Tag(name = "Products", description = "Create, update, search, and retrieve products.")
public class ProductController {

    private final CreateProductService createProductService;
    private final GetProductsService getProductsService;
    private final UpdateProductService updateProductService;
    private final DeleteProductService deleteProductService;
    private final GetProductService getProductService;

    public ProductController(
            CreateProductService createProductService,
            GetProductsService getProductsService,
            UpdateProductService updateProductService,
            DeleteProductService deleteProductService,
            GetProductService getProductService) {

        this.createProductService = createProductService;
        this.getProductsService = getProductsService;
        this.updateProductService = updateProductService;
        this.deleteProductService = deleteProductService;
        this.getProductService = getProductService;
    }

    @PostMapping("/product")
    @Operation(
            summary = "Create a product",
            description = "Creates a product. Category references must use existing category IDs.",
            requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(
                    description = "Product details and optional existing category references.",
                    required = true,
                    content = @Content(
                            mediaType = "application/json",
                            examples = @ExampleObject(
                                    name = "Product",
                                    value = """
                                            {
                                              "name": "Coursework Mug",
                                              "description": "A durable ceramic mug for daily use.",
                                              "price": 12.5,
                                              "stockQuantity": 10,
                                              "categories": [{"id": 1}]
                                            }
                                            """
                            )
                    )
            )
    )
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Product created.",
                    content = @Content(schema = @Schema(implementation = ProductDTO.class))),
            @ApiResponse(responseCode = "400", description = "Invalid product fields.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "404", description = "A referenced category was not found.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "409", description = "A recognized database constraint conflict.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "500", description = "Unexpected server error.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<ProductDTO> createProduct(
            @Valid @RequestBody Product product) {

        return createProductService.execute(product);
    }

    @PutMapping("/product/{id}")
    @Operation(
            summary = "Update a product",
            description = "Replaces editable product fields and category references for the specified product."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Product updated.",
                    content = @Content(schema = @Schema(implementation = ProductDTO.class))),
            @ApiResponse(responseCode = "400", description = "Invalid product fields or ID.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "404", description = "Product or referenced category not found.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "409", description = "A recognized database constraint conflict.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "500", description = "Unexpected server error.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<ProductDTO> updateProduct(
            @Parameter(description = "Positive product ID.", example = "1")
            @PathVariable @Positive Integer id,
            @Valid @RequestBody Product product) {

        return updateProductService.execute(
                new UpdateProductCommand(id, product)
        );
    }

    @PatchMapping("/product/{id}/image")
    @Operation(
            summary = "Update product image",
            description = "Updates only the image URL of the specified product."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Product image updated.",
                    content = @Content(schema = @Schema(implementation = ProductDTO.class))),
            @ApiResponse(responseCode = "400", description = "Invalid product ID or image URL."),
            @ApiResponse(responseCode = "404", description = "Product not found.")
    })
    public ResponseEntity<ProductDTO> updateProductImage(
            @Parameter(description = "Positive product ID.", example = "1")
            @PathVariable @Positive Integer id,
            @Valid @RequestBody ProductImageRequest request) {

        return updateProductService.updateImage(id, request.getImageUrl());
    }

    @GetMapping("/products")
    @Operation(
            summary = "Search products",
            description = "Returns a zero-based page of products with optional name, category, price, and stock filters."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Matching products and total count.",
                    content = @Content(schema = @Schema(implementation = ProductPageDTO.class))),
            @ApiResponse(responseCode = "400", description = "Invalid filters, pagination, sorting, or parameter type.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "500", description = "Unexpected server error.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<ProductPageDTO> getProducts(
            @Parameter(description = "Optional case-insensitive name search.", example = "mug")
            @RequestParam(required = false) String name,
            @Parameter(description = "Optional positive category ID.", example = "1")
            @RequestParam(required = false) @Positive Integer categoryId,
            @Parameter(description = "Optional minimum price, inclusive.", example = "5.0", schema = @Schema(minimum = "0"))
            @RequestParam(required = false) @PositiveOrZero Double minPrice,
            @Parameter(description = "Optional maximum price, inclusive.", example = "50.0", schema = @Schema(minimum = "0"))
            @RequestParam(required = false) @PositiveOrZero Double maxPrice,
            @Parameter(description = "Optional stock filter.", example = "true")
            @RequestParam(required = false) Boolean inStock,
            @Parameter(description = "Zero-based page index.", example = "0", schema = @Schema(defaultValue = "0", minimum = "0"))
            @RequestParam(defaultValue = "0") @PositiveOrZero int page,
            @Parameter(description = "Page size from 1 to 100.", example = "10", schema = @Schema(defaultValue = "10", minimum = "1", maximum = "100"))
            @RequestParam(defaultValue = "10") @Positive @Max(100) int size,
            @Parameter(description = "Allowed sort fields: id, name, price.", example = "id", schema = @Schema(defaultValue = "id", allowableValues = {"id", "name", "price"}))
            @RequestParam(defaultValue = "id") String sortBy,
            @Parameter(description = "Sort direction.", example = "asc", schema = @Schema(defaultValue = "asc", allowableValues = {"asc", "desc"}))
            @RequestParam(defaultValue = "asc") String direction) {

        ProductSearchCriteria criteria = new ProductSearchCriteria(
                name,
                categoryId,
                minPrice,
                maxPrice,
                inStock,
                page,
                size,
                sortBy,
                direction
        );

        return getProductsService.execute(criteria);
    }

    @GetMapping("/product/{id}")
    @Operation(summary = "Get a product", description = "Retrieves a product by ID.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Product found.",
                    content = @Content(schema = @Schema(implementation = ProductDTO.class))),
            @ApiResponse(responseCode = "400", description = "Invalid product ID.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "404", description = "Product not found.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "500", description = "Unexpected server error.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<ProductDTO> getProductById(
            @Parameter(description = "Positive product ID.", example = "1")
            @PathVariable @Positive Integer id) {

        return getProductService.execute(id);
    }

    @DeleteMapping("/product/{id}")
    @Operation(summary = "Delete a product", description = "Deletes the specified product.")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Product deleted."),
            @ApiResponse(responseCode = "400", description = "Invalid product ID.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "404", description = "Product not found.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "409", description = "A recognized database constraint conflict.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "500", description = "Unexpected server error.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<Void> deleteProduct(
            @Parameter(description = "Positive product ID.", example = "1")
            @PathVariable @Positive Integer id) {

        return deleteProductService.execute(id);
    }
}