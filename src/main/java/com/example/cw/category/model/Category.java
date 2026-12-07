package com.example.cw.category.model;

import com.example.cw.product.model.Product;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "category")
@Getter
@Setter
@NoArgsConstructor
@Schema(name = "Category", description = "Category request fields.")
public class Category {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Schema(description = "Database-generated category ID.", accessMode = Schema.AccessMode.READ_ONLY)
    private Integer id;

    @NotBlank(message = "Name is required!")
    @Column(nullable = false, unique = true)
    @Schema(description = "Required unique category name.", example = "Electronics", requiredMode = Schema.RequiredMode.REQUIRED)
    private String name;

    @Schema(description = "Optional category description.", example = "Electronic products")
    private String description;

    @ManyToMany(mappedBy = "categories")
    @Schema(hidden = true)
    private Set<Product> products = new HashSet<>();
}