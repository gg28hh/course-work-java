package com.example.cw.category.model;

import io.swagger.v3.oas.annotations.media.Schema;

import java.util.List;

@Schema(description = "A page of categories and pagination metadata.")
public record CategoryPageDTO(
    @Schema(description = "Categories on this page.")
    List<CategoryDTO> categories,
    @Schema(description = "Total number of categories matching the filter.", example = "20")
    long totalCategories,
    @Schema(description = "Zero-based page index.", example = "0")
    int currentPage,
    @Schema(description = "Number of available pages.", example = "2")
    int totalPages,
    @Schema(description = "Requested page size.", example = "10")
    int pageSize

    ){
}
