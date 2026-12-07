package com.example.cw.category;

import com.example.cw.category.model.*;
import com.example.cw.category.services.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.example.cw.product.model.ErrorResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;

import java.util.List;

@RestController
@Tag(name = "Categories", description = "Create, update, search, and retrieve product categories.")
public class CategoryController {

    private final CreateCategoryService createCategoryService;
    private final GetCategoriesService getCategoriesService;
    private final UpdateCategoryService updateCategoryService;
    private final DeleteCategoryService deleteCategoryService;
    private final GetCategoryService getCategoryService;

    public CategoryController(CreateCategoryService createCategoryService,
                              GetCategoriesService getCategoriesService,
                              UpdateCategoryService updateCategoryService,
                              DeleteCategoryService deleteCategoryService,
                              GetCategoryService getCategoryService) {
        this.createCategoryService = createCategoryService;
        this.getCategoriesService = getCategoriesService;
        this.updateCategoryService = updateCategoryService;
        this.deleteCategoryService = deleteCategoryService;
        this.getCategoryService = getCategoryService;
    }

    @PostMapping("/category")
    @Operation(
            summary = "Create a category",
            description = "Creates a uniquely named product category.",
            requestBody = @io.swagger.v3.oas.annotations.parameters.RequestBody(
                    description = "Category name and optional description.",
                    required = true,
                    content = @Content(
                            mediaType = "application/json",
                            examples = @ExampleObject(
                                    name = "Category",
                                    value = """
                                            {
                                              "name": "Electronics",
                                              "description": "Electronic products"
                                            }
                                            """
                            )
                    )
            )
    )
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Category created.",
                    content = @Content(schema = @Schema(implementation = CategoryDTO.class))),
            @ApiResponse(responseCode = "400", description = "Invalid category fields.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "409", description = "A category with this name already exists.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "500", description = "Unexpected server error.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<CategoryDTO> createCategory(
            @Valid @RequestBody Category category) {

        return createCategoryService.execute(category);
    }

    @PutMapping("/category/{id}")
    @Operation(summary = "Update a category", description = "Updates the name and description of a category.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Category updated.",
                    content = @Content(schema = @Schema(implementation = CategoryDTO.class))),
            @ApiResponse(responseCode = "400", description = "Invalid category fields or ID.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "404", description = "Category not found.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "409", description = "The category name is already in use.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "500", description = "Unexpected server error.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<CategoryDTO> updateCategory(
            @Parameter(description = "Positive category ID.", example = "1")
            @PathVariable @Positive Integer id,
            @Valid @RequestBody Category category) {

        return updateCategoryService.execute(
                new UpdateCategoryCommand(id, category)
        );
    }

    @GetMapping("/categories")
    @Operation(
            summary = "Search categories",
            description = "Returns a zero-based page of categories, optionally filtered by name."
    )
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Matching categories and pagination metadata.",
                    content = @Content(schema = @Schema(implementation = CategoryPageDTO.class))),
            @ApiResponse(responseCode = "400", description = "Invalid pagination, sorting, or parameter type.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "500", description = "Unexpected server error.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<CategoryPageDTO> getCategories(
            @Parameter(description = "Optional category name filter.", example = "Electronics")
            @RequestParam(required = false) String name,
            @Parameter(description = "Zero-based page index.", example = "0", schema = @Schema(defaultValue = "0", minimum = "0"))
            @RequestParam(defaultValue = "0") @PositiveOrZero int page,
            @Parameter(description = "Page size from 1 to 100.", example = "10", schema = @Schema(defaultValue = "10", minimum = "1", maximum = "100"))
            @RequestParam(defaultValue = "10") @Positive @Max(100) int size,
            @Parameter(description = "Allowed sort fields: id or name.", example = "id", schema = @Schema(defaultValue = "id", allowableValues = {"id", "name"}))
            @RequestParam(defaultValue = "id") String sortBy,
            @Parameter(description = "Sort direction.", example = "asc", schema = @Schema(defaultValue = "asc", allowableValues = {"asc", "desc"}))
            @RequestParam(defaultValue = "asc") String direction) {

        CategorySearchCriteria criteria = new CategorySearchCriteria(
                name,
                page,
                size,
                sortBy,
                direction
        );

        return getCategoriesService.execute(criteria);
    }

    @GetMapping("/category/{id}")
    @Operation(summary = "Get a category", description = "Retrieves a category by ID.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Category found.",
                    content = @Content(schema = @Schema(implementation = CategoryDTO.class))),
            @ApiResponse(responseCode = "400", description = "Invalid category ID.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "404", description = "Category not found.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "500", description = "Unexpected server error.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<CategoryDTO> getCategoryById(
            @Parameter(description = "Positive category ID.", example = "1")
            @PathVariable @Positive Integer id) {

        return getCategoryService.execute(id);
    }

    @DeleteMapping("/category/{id}")
    @Operation(summary = "Delete a category", description = "Deletes the specified category.")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Category deleted."),
            @ApiResponse(responseCode = "400", description = "Invalid category ID.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "404", description = "Category not found.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "409", description = "A recognized database constraint conflict.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
            @ApiResponse(responseCode = "500", description = "Unexpected server error.",
                    content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<Void> deleteCategory(
            @Parameter(description = "Positive category ID.", example = "1")
            @PathVariable @Positive Integer id) {

        return deleteCategoryService.execute(id);
    }
}
