package com.example.cw.product.model;

import io.swagger.v3.oas.annotations.media.Schema;

import java.util.List;

@Schema(description = "A page of matching products and its total result count.")
public record ProductPageDTO(
        @Schema(description = "Products on this page.")
        List<ProductDTO> products,
        @Schema(description = "Total number of products matching the filters.", example = "25")
        long totalProducts
) {}