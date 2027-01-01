package com.example.cw.product.model;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

@Data
@Schema(description = "Product data returned by the API.")
public class ProductDTO {
    @Schema(description = "Product ID.", example = "1")
    private Integer id;
    @Schema(description = "Product name.", example = "Coursework Mug")
    private String name;
    @Schema(description = "Product description.")
    private String description;
    @Schema(description = "Non-negative unit price.", example = "12.5")
    private Double price;
    @Schema(description = "Available stock; zero means out of stock.", example = "10")
    private Integer stockQuantity;
    @Schema(description = "URL of the product image.")
    private String imageUrl;

}
