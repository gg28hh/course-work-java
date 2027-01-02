# Order module and lifecycle

[Cart & Order overview](README.md) · [Architecture](architecture.md)

## 1. Responsibility

The Order module turns an existing non-empty cart into a persistent purchase, records the item snapshots and total, deducts inventory and manages the order's permitted status transitions. It also provides retrieval of one order or the orders belonging to a selected user.

Source: [order package](../../src/main/java/com/example/cw/order).

## 2. REST contract

| HTTP method and path | Request | Service | Success |
|---|---|---|---|
| `POST /api/orders/checkout` | JSON: `{"userId":1}` | `CheckoutOrderService` | 201 |
| `GET /api/orders?userId=1` | Required positive user ID | `GetOrdersService` | 200 |
| `GET /api/orders/{orderId}` | Positive order ID | `GetOrderService` | 200 |
| `PATCH /api/orders/{orderId}/status` | JSON: `{"status":"CONFIRMED"}` | `UpdateOrderStatusService` | 200 |

The API uses existing numeric IDs. It returns an `OrderDTO` or, for the list endpoint, order DTOs. Cancellation is a status change using the PATCH endpoint, not deletion of an order.

## 3. Checkout algorithm

[`CheckoutOrderService`](../../src/main/java/com/example/cw/order/services/CheckoutOrderService.java) is the central business operation:

1. Validate the command and user ID; in the integrated version, load the User from the user repository.
2. Find that user's cart. A missing cart returns 404; an existing empty cart is rejected.
3. Copy the cart lines and sort them by ascending product ID.
4. Create an Order for the user, initially in `PENDING`.
5. For each line, load the associated product with a pessimistic write lock; confirm a valid positive quantity, sufficient stock and valid non-negative finite price.
6. Convert the price to `BigDecimal` at scale 2 using `HALF_UP`; calculate the line amount and deduct the purchased quantity from the managed Product.
7. Create an OrderItem containing product reference, purchased name, quantity and unit-price snapshot, associate it with the order and accumulate the total.
8. Save and flush the order (including its items), clear the cart lines and save/flush the cart.
9. Return the mapped order with HTTP 201 if the transaction succeeds. A failure during the operation rolls back its database changes.

The checkout service coordinates order placement and inventory updates within a single business transaction.

```mermaid
sequenceDiagram
    participant Client as Client
    participant Controller as OrderController
    participant Service as CheckoutOrderService
    participant DB as JPA/MySQL
    Client->>Controller: POST /api/orders/checkout
    Controller->>Service: Execute CheckoutOrderCommand
    Service->>DB: Find user and cart
    loop Cart lines in product ID order
        Service->>DB: Lock and read Product
        DB-->>Service: Current stock and price
        Service->>Service: Validate and create item snapshot
        Service->>DB: Deduct stock in transaction
    end
    Service->>DB: Persist order and items
    Service->>DB: Clear cart items
    Note over Service,DB: Commit together or roll back together
    Service-->>Controller: OrderDTO
    Controller-->>Client: 201 Created
```

## 4. Order and price snapshots

Illustrative order output (not a captured API response):

```json
{
  "id": 25,
  "userId": 1,
  "status": "PENDING",
  "totalPrice": 30.00,
  "createdAt": "2027-01-02T12:30:00",
  "items": [
    {
      "id": 40,
      "productId": 7,
      "productName": "Desk lamp",
      "unitPrice": 15.00,
      "quantity": 2,
      "subtotal": 30.00
    }
  ]
}
```

The Order entity stores a creation time, status and total. The OrderItem entity keeps the product-name and unit-price snapshots at purchase time. This protects the historical amounts and descriptions from later edits to the catalog. `OrderMapper` exposes the recorded fields and line subtotals in dedicated DTOs.

## 5. Retrieval

- `GetOrderService` retrieves a single order by its ID; an absent order returns 404.
- `GetOrdersService` reads the set of orders for a selected user. The integrated implementation checks that this user exists and queries through the User association using `findByUser_Id`.
- Both use read-only transactions and map the result to DTOs rather than returning entity graphs.

## 6. Order status model

[`OrderStatus`](../../src/main/java/com/example/cw/order/model/OrderStatus.java) is a Java enum stored as a string in the database:

```mermaid
stateDiagram-v2
    [*] --> PENDING
    PENDING --> CONFIRMED
    PENDING --> CANCELLED
    CONFIRMED --> SHIPPED
    CONFIRMED --> CANCELLED
    SHIPPED --> DELIVERED
    DELIVERED --> [*]
    CANCELLED --> [*]
```

| Current status | Permitted different status | Meaning |
|---|---|---|
| PENDING | CONFIRMED, CANCELLED | Order was placed; confirmation or cancellation can follow. |
| CONFIRMED | SHIPPED, CANCELLED | Order is confirmed but can still be cancelled before shipment. |
| SHIPPED | DELIVERED | Order may be marked delivered. |
| DELIVERED | None | Terminal completed status. |
| CANCELLED | None | Terminal cancelled status. |

A request to set the existing status again succeeds without repeating the side effects. Any non-listed transition to a different status is rejected. For example, PENDING → DELIVERED and SHIPPED → CANCELLED are not allowed.

## 7. Cancellation and inventory restoration

[`UpdateOrderStatusService`](../../src/main/java/com/example/cw/order/services/UpdateOrderStatusService.java) locks the order row through `OrderRepository.findByIdForUpdate` before inspecting its status. It then:

1. Returns the current order without modifying stock when the target status is already the current status.
2. Checks that a different target status is allowed.
3. When the target is CANCELLED, sorts the order lines by product ID and locks each product for writing.
4. Increases inventory by the purchased quantity of each line; checks for invalid current stock and integer overflow.
5. Updates and flushes the order status, within the same transaction as the inventory restoration.

This retains the historical order and items. A repeated cancellation does not trigger a second restoration. Locking the order also serializes competing status updates on that order. The design is explained further in [transactions and concurrency](transactions-and-concurrency.md).

## 8. Implementation map

| File / group | Purpose |
|---|---|
| `OrderController.java` | REST endpoints for checkout, retrieval and status management. |
| `OrderRepository.java` | Order lookup and custom lock query for status updates. |
| `OrderProductRepository.java` | Custom JPQL product write-lock lookup used by checkout and restoration. |
| `OrderItemRepository.java` | Order-item persistence and queries. |
| `model/Order.java`, `model/OrderItem.java`, `model/OrderStatus.java` | Persistent order, snapshots and lifecycle. |
| `model/CheckoutOrderCommand.java`, `UpdateOrderStatusCommand.java` | Checkout and status change inputs. |
| `model/OrderDTO.java`, `OrderItemDTO.java` | Public order and item outputs. |
| `mapper/OrderMapper.java` | Snapshot-based entity-to-DTO mapping. |
| `services/CheckoutOrderService.java` | Atomic purchasing workflow. |
| `services/GetOrderService.java`, `GetOrdersService.java` | Retrieval. |
| `services/UpdateOrderStatusService.java` | State-transition policy and cancellation. |
