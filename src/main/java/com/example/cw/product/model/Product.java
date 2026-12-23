package com.example.cw.product.model;

import com.example.cw.category.model.Category;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;

import java.util.HashSet;
import java.util.Set;

@Entity
@Data
@Table(name = "product")
@Schema(name = "Product", description = "Product request fields and category references.")
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    @Schema(description = "Database-generated product ID.", accessMode = Schema.AccessMode.READ_ONLY)
    private Integer id;

    @NotBlank(message = "Name is required!")
    @Column(name = "name")
    @Schema(description = "Product name.", example = "Coursework Mug", requiredMode = Schema.RequiredMode.REQUIRED)
    private String name;

    @NotBlank(message = "Description is required!")
    @Size(min = 15, message = "Description must be longer!")
    @Column(name = "description")
    @Schema(description = "Product description (at least 15 characters).", example = "A durable ceramic mug for daily use.", requiredMode = Schema.RequiredMode.REQUIRED)
    private String description;

    @NotNull(message = "Price is required!")
    @PositiveOrZero(message = "Price cannot be negative!")
    @Column(name = "price")
    @Schema(description = "Non-negative unit price.", example = "12.5", minimum = "0", requiredMode = Schema.RequiredMode.REQUIRED)
    private Double price;

    @NotNull(message = "Quantity is required!")
    @PositiveOrZero(message = "Quantity cannot be negative!")
    @Column(name = "stock_quantity", nullable = false)
    @Schema(description = "Available stock. Zero is valid for out-of-stock products.", example = "10", minimum = "0", requiredMode = Schema.RequiredMode.REQUIRED)
    private Integer stockQuantity = 0;

    @Column(name = "image_url", length = 1000)
    @Schema(description = "URL of the product image.")
    private String imageUrl;

    @ManyToMany
    @JoinTable(
            name = "product_categories",
            joinColumns = @JoinColumn(name = "product_id"),
            inverseJoinColumns = @JoinColumn(name = "category_id")
    )
    @Schema(description = "Existing category references. Each object must provide its category ID.", example = "[{\"id\":1}]")
    private Set<Category> categories = new HashSet<>();
}

