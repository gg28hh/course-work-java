package com.example.cw.order;

import com.example.cw.order.model.Order;
import com.example.cw.order.model.OrderItem;
import com.example.cw.order.model.OrderStatus;
import com.example.cw.product.model.Product;
import com.example.cw.exceptions.UserNotFoundException;
import com.example.cw.order.mapper.OrderMapper;
import com.example.cw.order.services.GetOrdersService;
import com.example.cw.user.UserRepository;
import com.example.cw.user.model.User;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

import org.springframework.beans.factory.annotation.Autowired;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@DataJpaTest
@AutoConfigureTestDatabase(
        replace = AutoConfigureTestDatabase.Replace.NONE
)
@ActiveProfiles("cart-test")
@Import({GetOrdersService.class, OrderMapper.class})
@EnabledIfEnvironmentVariable(
        named = "CART_TEST_DB_PASSWORD",
        matches = ".+"
)
class OrderPersistenceIntegrationTest {

    @PersistenceContext
    private EntityManager entityManager;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private GetOrdersService getOrdersService;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void shouldSaveAndLoadOrderWithItemsFromMySQL() {

        User user = createUser();

        Product product = new Product();
        product.setName("MySQL Order Test Product");
        product.setDescription(
                "Product used for MySQL order integration testing."
        );
        product.setPrice(25.50);
        product.setStockQuantity(10);

        entityManager.persist(product);

        Order order = new Order(user);

        OrderItem orderItem = new OrderItem(
                product,
                3,
                new BigDecimal("25.50")
        );

        order.addItem(orderItem);

        order.setTotalPrice(new BigDecimal("76.50"));

        entityManager.persist(order);
        entityManager.flush();

        Integer orderId = order.getId();
        Integer productId = product.getId();

        entityManager.clear();

        Order savedOrder = entityManager.find(
                Order.class,
                orderId
        );

        assertNotNull(savedOrder);
        assertEquals(user.getId(), savedOrder.getUser().getId());
        assertEquals(OrderStatus.PENDING, savedOrder.getStatus());
        assertNotNull(savedOrder.getCreatedAt());

        assertEquals(
                0,
                new BigDecimal("76.50")
                        .compareTo(savedOrder.getTotalPrice())
        );

        assertEquals(1, savedOrder.getItems().size());

        OrderItem savedItem = savedOrder.getItems().get(0);

        assertEquals(
                productId,
                savedItem.getProduct().getId()
        );

        assertEquals(
                "MySQL Order Test Product",
                savedItem.getProductName()
        );

        assertEquals(3, savedItem.getQuantity());

        assertEquals(
                0,
                new BigDecimal("25.50")
                        .compareTo(savedItem.getUnitPrice())
        );

        assertEquals(
                0,
                new BigDecimal("76.50")
                        .compareTo(savedItem.getSubtotal())
        );

        assertEquals(
                savedOrder.getId(),
                savedItem.getOrder().getId()
        );
    }

    @Test
    void shouldReturnOnlyOrdersBelongingToRequestedUser() {

        User firstUser = createUser();
        User secondUser = createUser();

        Order firstOrder = new Order(firstUser);
        Order anotherFirstOrder = new Order(firstUser);
        Order secondOrder = new Order(secondUser);

        entityManager.persist(firstOrder);
        entityManager.persist(anotherFirstOrder);
        entityManager.persist(secondOrder);
        entityManager.flush();

        var response = getOrdersService.execute(firstUser.getId());

        assertEquals(2, response.getBody().size());
        assertTrue(response.getBody().stream()
                .allMatch(order -> firstUser.getId().equals(order.getUserId())));
    }

    @Test
    void shouldRejectOrderUserForeignKeyForMissingUser() {

        Integer missingUserId = findMissingUserId();

        assertThrows(
                DataIntegrityViolationException.class,
                () -> jdbcTemplate.update(
                        "INSERT INTO customer_orders " +
                                "(user_id, status, total_price, created_at) " +
                                "VALUES (?, 'PENDING', 0, CURRENT_TIMESTAMP)",
                        missingUserId
                )
        );
    }

    @Test
    void shouldRejectOrderListingForMissingUser() {

        assertThrows(
                UserNotFoundException.class,
                () -> getOrdersService.execute(Integer.MAX_VALUE)
        );
    }

    private User createUser() {
        User user = new User();
        user.setFirstName("Order");
        user.setLastName("Integration");
        user.setEmail("order-" + UUID.randomUUID() + "@example.test");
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