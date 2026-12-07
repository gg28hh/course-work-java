package com.example.cw;

import com.example.cw.cart.services.AddCartItemService;
import com.example.cw.cart.services.ClearCartService;
import com.example.cw.cart.services.GetCartService;
import com.example.cw.cart.services.RemoveCartItemService;
import com.example.cw.cart.services.UpdateCartItemService;
import com.example.cw.category.services.CreateCategoryService;
import com.example.cw.category.services.DeleteCategoryService;
import com.example.cw.category.services.GetCategoriesService;
import com.example.cw.category.services.GetCategoryService;
import com.example.cw.category.services.UpdateCategoryService;
import com.example.cw.order.services.CheckoutOrderService;
import com.example.cw.order.services.GetOrderService;
import com.example.cw.order.services.GetOrdersService;
import com.example.cw.order.services.UpdateOrderStatusService;
import com.example.cw.product.services.CreateProductService;
import com.example.cw.product.services.DeleteProductService;
import com.example.cw.product.services.GetProductService;
import com.example.cw.product.services.GetProductsService;
import com.example.cw.product.services.UpdateProductService;
import com.example.cw.user.services.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.autoconfigure.exclude="
                + "org.springframework.boot.jdbc.autoconfigure.DataSourceAutoConfiguration,"
                + "org.springframework.boot.hibernate.autoconfigure.HibernateJpaAutoConfiguration,"
                + "org.springframework.boot.data.jpa.autoconfigure.DataJpaRepositoriesAutoConfiguration"
})
@AutoConfigureMockMvc
class OpenApiDocumentationTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private CreateProductService createProductService;
    @MockitoBean
    private GetProductsService getProductsService;
    @MockitoBean
    private UpdateProductService updateProductService;
    @MockitoBean
    private DeleteProductService deleteProductService;
    @MockitoBean
    private GetProductService getProductService;

    @MockitoBean
    private CreateCategoryService createCategoryService;
    @MockitoBean
    private GetCategoriesService getCategoriesService;
    @MockitoBean
    private UpdateCategoryService updateCategoryService;
    @MockitoBean
    private DeleteCategoryService deleteCategoryService;
    @MockitoBean
    private GetCategoryService getCategoryService;

    @MockitoBean
    private UserService userService;

    @MockitoBean
    private GetCartService getCartService;
    @MockitoBean
    private AddCartItemService addCartItemService;
    @MockitoBean
    private UpdateCartItemService updateCartItemService;
    @MockitoBean
    private RemoveCartItemService removeCartItemService;
    @MockitoBean
    private ClearCartService clearCartService;

    @MockitoBean
    private CheckoutOrderService checkoutOrderService;
    @MockitoBean
    private GetOrdersService getOrdersService;
    @MockitoBean
    private GetOrderService getOrderService;
    @MockitoBean
    private UpdateOrderStatusService updateOrderStatusService;

    @Test
    void generatedOpenApiJsonContainsMetadataAndAllExistingEndpoints()
            throws Exception {
        mockMvc.perform(get("/v3/api-docs").accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.openapi").exists())
                .andExpect(jsonPath("$.info.title").value("E-Commerce REST API"))
                .andExpect(jsonPath("$.info.description")
                        .value("University coursework e-commerce backend for product, category, user, cart, and order management."))
                .andExpect(jsonPath("$.info.version").value("1.0.0"))
                .andExpect(jsonPath("$.paths['/product'].post").exists())
                .andExpect(jsonPath("$.paths['/products'].get").exists())
                .andExpect(jsonPath("$.paths['/product/{id}'].get").exists())
                .andExpect(jsonPath("$.paths['/product/{id}'].put").exists())
                .andExpect(jsonPath("$.paths['/product/{id}'].delete").exists())
                .andExpect(jsonPath("$.paths['/category'].post").exists())
                .andExpect(jsonPath("$.paths['/categories'].get").exists())
                .andExpect(jsonPath("$.paths['/category/{id}'].get").exists())
                .andExpect(jsonPath("$.paths['/category/{id}'].put").exists())
                .andExpect(jsonPath("$.paths['/category/{id}'].delete").exists())
                .andExpect(jsonPath("$.paths['/users'].get").exists())
                .andExpect(jsonPath("$.paths['/users'].post").exists())
                .andExpect(jsonPath("$.paths['/users/{id}'].get").exists())
                .andExpect(jsonPath("$.paths['/users/{id}'].put").exists())
                .andExpect(jsonPath("$.paths['/api/cart/{userId}'].get").exists())
                .andExpect(jsonPath("$.paths['/api/cart/{userId}/items'].delete").exists())
                .andExpect(jsonPath("$.paths['/api/cart/items'].post").exists())
                .andExpect(jsonPath("$.paths['/api/cart/items'].put").exists())
                .andExpect(jsonPath("$.paths['/api/cart/items'].delete").exists())
                .andExpect(jsonPath("$.paths['/api/orders/checkout'].post").exists())
                .andExpect(jsonPath("$.paths['/api/orders'].get").exists())
                .andExpect(jsonPath("$.paths['/api/orders/{orderId}'].get").exists())
                .andExpect(jsonPath("$.paths['/api/orders/{orderId}/status'].patch").exists());
    }

    @Test
    void generatedOpenApiJsonContainsSchemasExamplesAndErrorResponses()
            throws Exception {
        mockMvc.perform(get("/v3/api-docs").accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.components.schemas.Product").exists())
                .andExpect(jsonPath("$.components.schemas.ProductDTO").exists())
                .andExpect(jsonPath("$.components.schemas.Category").exists())
                .andExpect(jsonPath("$.components.schemas.CategoryDTO").exists())
                .andExpect(jsonPath("$.components.schemas.CreateUserRequest").exists())
                .andExpect(jsonPath("$.components.schemas.UserResponse").exists())
                .andExpect(jsonPath("$.components.schemas.CartItemRequest").exists())
                .andExpect(jsonPath("$.components.schemas.CartDTO").exists())
                .andExpect(jsonPath("$.components.schemas.CheckoutRequest").exists())
                .andExpect(jsonPath("$.components.schemas.OrderDTO").exists())
                .andExpect(jsonPath("$.components.schemas.OrderDTO.properties.status.enum")
                        .value(containsInAnyOrder(
                                "PENDING",
                                "CONFIRMED",
                                "SHIPPED",
                                "DELIVERED",
                                "CANCELLED")))
                .andExpect(jsonPath("$.components.schemas.ErrorResponse.properties.fieldErrors")
                        .exists())
                .andExpect(jsonPath("$.paths['/users'].post.requestBody.content['application/json'].examples.User.value.email")
                        .value("ada@example.com"))
                .andExpect(jsonPath("$.paths['/api/cart/items'].post.requestBody.content['application/json'].examples['Add cart item'].value.quantity")
                        .value(2))
                .andExpect(jsonPath("$.paths['/api/orders/checkout'].post.responses['201'].content['application/json'].schema.$ref")
                        .value("#/components/schemas/OrderDTO"))
                .andExpect(jsonPath("$.paths['/users'].post.responses['409'].content['application/json'].schema.$ref")
                        .value("#/components/schemas/ErrorResponse"))
                .andExpect(jsonPath("$.paths['/users'].post.responses['405'].headers.Allow")
                        .exists())
                .andExpect(jsonPath("$.paths['/users'].post.responses['415'].headers.Accept")
                        .exists());
    }

    @Test
    void swaggerUiAndYamlSpecificationAreAvailable() throws Exception {
        mockMvc.perform(get("/swagger-ui/index.html"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.TEXT_HTML));

        mockMvc.perform(get("/v3/api-docs.yaml"))
                .andExpect(status().isOk())
                .andExpect(content().string(org.hamcrest.Matchers.containsString(
                        "E-Commerce REST API")));
    }
}
