package com.example.cw.category.model;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

@Data
@Schema(description = "Category data returned by the API.")
public class CategoryDTO {

    @Schema(description = "Category ID.", example = "1")
    private Integer id;
    @Schema(description = "Category name.", example = "Electronics")
    private String name;
    @Schema(description = "Category description.", example = "Electronic products")
    private String description;
}