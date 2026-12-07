package com.example.cw.product;

import com.example.cw.product.model.*;
import com.example.cw.product.services.*;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;

@RestController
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
    public ResponseEntity<ProductDTO> createProduct(
            @Valid @RequestBody Product product) {

        return createProductService.execute(product);
    }

    @PutMapping("/product/{id}")
    public ResponseEntity<ProductDTO> updateProduct(
            @PathVariable @Positive Integer id,
            @Valid @RequestBody Product product) {

        return updateProductService.execute(
                new UpdateProductCommand(id, product)
        );
    }

    @GetMapping("/products")
    public ResponseEntity<ProductPageDTO> getProducts(
            @RequestParam(required = false) String name,
            @RequestParam(required = false) @Positive Integer categoryId,
            @RequestParam(required = false) @PositiveOrZero Double minPrice,
            @RequestParam(required = false) @PositiveOrZero Double maxPrice,
            @RequestParam(required = false) Boolean inStock,
            @RequestParam(defaultValue = "0") @PositiveOrZero int page,
            @RequestParam(defaultValue = "10") @Positive @Max(100) int size,
            @RequestParam(defaultValue = "id") String sortBy,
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
    public ResponseEntity<ProductDTO> getProductById(
            @PathVariable @Positive Integer id) {

        return getProductService.execute(id);
    }

    @DeleteMapping("/product/{id}")
    public ResponseEntity<Void> deleteProduct(
            @PathVariable @Positive Integer id) {

        return deleteProductService.execute(id);
    }
}