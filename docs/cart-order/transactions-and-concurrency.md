# Transactions, stock consistency and concurrent purchases

[Cart & Order overview](README.md) · [Order lifecycle](order-module.md)

## 1. Business problem

An online store must not sell more products than are available. Validating stock when a product is added to a cart is not sufficient. For example, if two customers add the same last available unit before either checks out, both carts can be valid at that time. The checkout must decide which customer can actually buy it, using the current database state.

The Cart and Order implementation addresses this through **transactional checkout with pessimistic write locks**, a custom JPQL query, deterministic product-lock ordering and rollback. This is the original Student 2 business scenario beyond CRUD.

## 2. Transaction boundaries

[`CheckoutOrderService`](../../src/main/java/com/example/cw/order/services/CheckoutOrderService.java) defines its operation with Spring's `@Transactional`. Within one transaction the service checks the cart and stock, changes the managed Product records, persists the order and item snapshots, and clears the cart. The database commit is the boundary at which all the successful changes become durable.

Calling `saveAndFlush` synchronizes changes to the database within that transaction; it does not independently commit the transaction. If a business validation raises an unchecked exception during checkout, Spring's standard transaction rollback behavior prevents the partially performed changes from being retained.

The same atomicity requirement applies to cancellation: restoring multiple products and updating the order status must succeed together.

## 3. Custom JPQL and pessimistic locking

[`OrderProductRepository`](../../src/main/java/com/example/cw/order/OrderProductRepository.java) extends `JpaRepository<Product, Integer>` and defines the specialized stock lookup:

```java
@Lock(LockModeType.PESSIMISTIC_WRITE)
@Query("SELECT p FROM Product p WHERE p.id = :productId")
Optional<Product> findByIdForUpdate(@Param("productId") Integer productId);
```

This is JPQL, expressed using the JPA entity rather than a physical table name. The lock requests exclusive write access to the selected product row for the relevant transaction; Hibernate and the database implement the locking behavior. Another competing checkout requiring that same row must wait for the conflicting transaction or encounter a database locking failure.

After a successful competing transaction completes, the next successful lock acquisition permits a fresh stock check on the protected row before it can be modified. The application rejects a request whose quantity exceeds the remaining inventory. The lock is not merely a Java in-memory synchronization mechanism; it is enforced by the database across transactions.

[`OrderRepository`](../../src/main/java/com/example/cw/order/OrderRepository.java) defines the corresponding locked order lookup:

```java
@Lock(LockModeType.PESSIMISTIC_WRITE)
@Query("SELECT o FROM Order o WHERE o.id = :orderId")
Optional<Order> findByIdForUpdate(@Param("orderId") Integer orderId);
```

The status service obtains this lock before checking the existing status and deciding whether to restore stock. Its product updates reuse the locked product query.

## 4. Scenario A: two buyers, one last unit

Initial state: Product P has `stockQuantity = 1`. Two different users each have one unit of P in their respective cart.

```mermaid
sequenceDiagram
    participant A as Customer A checkout
    participant D as MySQL Product P
    participant B as Customer B checkout
    A->>D: Acquire product write lock
    D-->>A: Stock = 1
    B->>D: Request same write lock
    Note over B,D: B waits while A holds the lock
    A->>D: Deduct 1 and commit purchase
    D-->>B: Lock acquired; stock = 0
    B->>B: Reject insufficient stock
    Note over A,B: One order; losing cart preserved
```

Either customer may win; the order shown is illustrative. The expected invariants are:

- Exactly one successful purchase.
- Final stock equals zero, not a negative value.
- Only the successful customer's order is persisted.
- The successful cart is cleared; the unsuccessful customer's selection is retained.

The original integration tests exercise this scenario with real database transactions rather than attempting to demonstrate thread safety through mocked repositories.

## 5. Scenario B: competing purchases of two products

Initial state: two products each have one unit available. Both customers have both products in their carts.

The checkout sorts its lines by product ID before taking write locks. The status restoration operation also sorts by product ID. Consistent lock order reduces the risk of deadlocks in these workflows: one transaction should not lock Product 2 first while a competing checkout locks Product 1 first and then both wait for the other.

The test checks that one complete order succeeds, the limited stock is not oversold, the other purchase does not leave a partial order and the unsuccessful cart remains intact. Deterministic lock ordering is a design choice used to reduce deadlock risk in the purchasing and restoration workflows.

## 6. Scenario C: rollback after a partial checkout attempt

Consider a cart containing a sufficient-stock product followed (in sorted order) by an insufficient-stock product. The service can already have changed the first managed product when the second line fails.

Because checkout is one transaction, the expected result is:

| Data | Before the attempt | After the failed attempt |
|---|---|---|
| Product 1 stock | 5 | 5 |
| Product 2 stock | 0 | 0 |
| Customer cart | Two lines | Both lines retained |
| New order | None | None persisted |

[`CheckoutRollbackIntegrationTest`](../../src/test/java/com/example/cw/order/CheckoutRollbackIntegrationTest.java) contains this rollback scenario. It explicitly verifies both stock values, cart content and absence of an order after a failed checkout.

## 7. Scenario D: repeated cancellation

For a successful order with a purchased quantity of 2, inventory is reduced by 2. On the first permitted transition to CANCELLED, the service restores 2. When the same target status is requested again, the locked order is already CANCELLED; the service returns the current DTO without restoring again.

The order lock prevents parallel status updates from freely reading and changing the same order state at the same time. The product locks protect the corresponding inventory updates. An invalid or overflowing stock restoration is rejected within the transaction so that a partially restored order is not committed.

## 8. Business logic summary

The original implementation coordinates Cart, Product, Order and OrderItem data through transactional services, explicit database locking and state-transition rules. These mechanisms address the business requirement to preserve stock consistency when orders are placed or cancelled and when competing buyers request limited inventory.

The corresponding unit and MySQL integration tests, including their expected outcomes and the test environment configuration, are documented in [automated testing](testing.md).
