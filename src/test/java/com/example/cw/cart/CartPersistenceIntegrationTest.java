package com.example.cw.cart;

import com.example.cw.cart.model.Cart;
import com.example.cw.cart.model.CartItem;
import com.example.cw.cart.mapper.CartMapper;
import com.example.cw.cart.model.CartDTO;
import com.example.cw.product.model.Product;
import com.example.cw.user.UserRepository;
import com.example.cw.user.model.User;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.hibernate.exception.ConstraintViolationException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@ActiveProfiles("cart-test")
@EnabledIfEnvironmentVariable(
        named = "CART_TEST_DB_PASSWORD",
        matches = ".+"
)
class CartPersistenceIntegrationTest {

    @PersistenceContext
    private EntityManager entityManager;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void shouldSaveAndLoadCartItemFromMySQL() {

        User user = createUser();

        // 1. Create a test product
        Product product = new Product();
        product.setName("MySQL Cart Test Product");
        product.setDescription("Product used for MySQL integration testing.");
        product.setPrice(25.50);
        product.setStockQuantity(10);

        entityManager.persist(product);

        // 2. Create a shopping cart
        Cart cart = new Cart(user);

        entityManager.persist(cart);

        // 3. Add a product to the cart
        CartItem cartItem = new CartItem(cart, product, 3);

        entityManager.persist(cartItem);

        // 4. Write changes to MySQL
        entityManager.flush();

        // 5. Clear Hibernate's memory cache
        entityManager.clear();

        // 6. Load the cart from MySQL
        Cart savedCart = entityManager
                .createQuery(
                        "SELECT c FROM Cart c WHERE c.user.id = :userId",
                        Cart.class
                )
                .setParameter("userId", user.getId())
                .getSingleResult();

        // 7. Load the cart item from MySQL
        CartItem savedItem = entityManager
                .createQuery(
                        "SELECT ci FROM CartItem ci WHERE ci.cart.user.id = :userId",
                        CartItem.class
                )
                .setParameter("userId", user.getId())
                .getSingleResult();

        // 8. Verify the saved information
        assertNotNull(savedCart);
        assertNotNull(savedItem);

        assertEquals(user.getId(), savedCart.getUser().getId());
        assertEquals(3, savedItem.getQuantity());
        CartDTO dto = new CartMapper().toDTO(savedCart);
        assertEquals(user.getId(), dto.getUserId());
        assertEquals(
                "MySQL Cart Test Product",
                savedItem.getProduct().getName()
        );
        assertEquals(
                savedCart.getId(),
                savedItem.getCart().getId()
        );
    }

    @Test
    void shouldEnforceOneCartPerUserAtDatabaseLevel() {

        User user = createUser();
        entityManager.persist(new Cart(user));
        entityManager.flush();

        assertThrows(
                ConstraintViolationException.class,
                () -> {
                    entityManager.persist(new Cart(user));
                    entityManager.flush();
                }
        );
    }

    @Test
    void shouldEnforceCartUserForeignKeyAtDatabaseLevel() {

        Integer missingUserId = findMissingUserId();

        assertThrows(
                DataIntegrityViolationException.class,
                () -> jdbcTemplate.update(
                        "INSERT INTO carts (user_id) VALUES (?)",
                        missingUserId
                )
        );
    }

    private User createUser() {
        User user = new User();
        user.setFirstName("Cart");
        user.setLastName("Integration");
        user.setEmail("cart-" + UUID.randomUUID() + "@example.test");
        entityManager.persist(user);
        entityManager.flush();
        return user;
    }

    private Integer findMissingUserId() {
        Integer missingUserId = Integer.MAX_VALUE;
        while (userRepository.existsById(missingUserId)) {
            missingUserId--;
        }
        return missingUserId;
    }
}