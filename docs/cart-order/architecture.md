# Architecture and data model

[Cart & Order overview](README.md)

## 1. Integration with the existing architecture

The modules follow the project's domain-based package structure under `src/main/java/com/example/cw`. The original implementation uses the existing Java/Spring Boot, Spring MVC, Spring Data JPA, Hibernate, MySQL and Maven stack.

```mermaid
flowchart TD
    UI["React storefront / Swagger UI"] --> CC["CartController"]
    UI --> OC["OrderController"]
    CC --> CS["Cart command / query services"]
    OC --> OS["Order command / query services"]
    CS --> CR["CartRepository / CartItemRepository"]
    CS --> PR["ProductRepository"]
    OS --> CR
    OS --> OR["OrderRepository"]
    OS --> OPR["OrderProductRepository"]
    CS --> UR["UserRepository"]
    OS --> UR
    CS --> CM["CartMapper"]
    OS --> OM["OrderMapper"]
    CR --> DB[("MySQL")]
    PR --> DB
    OR --> DB
    OPR --> DB
    UR --> DB
    CM --> CD["CartDTO / CartItemDTO"]
    OM --> OD["OrderDTO / OrderItemDTO"]
```

The diagram represents the integrated baseline. The User repository connections and frontend were added by the team after the original Cart and Order PR.

| Layer | Responsibility |
|---|---|
| Controller | Route HTTP calls, read request parameters and bodies, invoke the corresponding service. The integrated controllers also apply Jakarta validation and OpenAPI annotations. |
| Command / Query | Existing project abstractions distinguish operations that modify state from those that read it. Services implement the relevant interface and expose `execute(...)`. |
| Service | Enforce business rules, handle state changes, define transaction boundaries and coordinate repository operations. |
| Repository | Persist and query domain entities using Spring Data JPA, including custom JPQL queries to acquire write locks. |
| Entity | Represent the persistent data and relationships, with JPA annotations and domain constraints. |
| Mapper / DTO | Convert the internal JPA model into explicit REST response data; calculate cart amounts and present order snapshots. |

## 2. Domain model

```mermaid
erDiagram
    USERS ||--o| CARTS : owns
    CARTS ||--o{ CART_ITEMS : contains
    PRODUCT ||--o{ CART_ITEMS : selected_as
    USERS ||--o{ CUSTOMER_ORDERS : places
    CUSTOMER_ORDERS ||--o{ ORDER_ITEMS : contains
    PRODUCT ||--o{ ORDER_ITEMS : purchased_as
```

This diagram covers the Cart & Order portion of the integrated JPA model. Product–Category is an additional many-to-many association in the catalog module, documented in the shared [database model](../database-erd.md).

| Entity | Mapped table | Main properties / responsibilities |
|---|---|---|
| [`Cart`](../../src/main/java/com/example/cw/cart/model/Cart.java) | `carts` | Generated ID, unique non-null user reference, collection of cart items. |
| [`CartItem`](../../src/main/java/com/example/cw/cart/model/CartItem.java) | `cart_items` | Generated ID, cart and product references, quantity. Unique cart/product pair. |
| [`Order`](../../src/main/java/com/example/cw/order/model/Order.java) | `customer_orders` | Generated ID, user reference, status, total price, creation time, order-item collection. Initial status `PENDING`. |
| [`OrderItem`](../../src/main/java/com/example/cw/order/model/OrderItem.java) | `order_items` | Generated ID, order and product references, purchased product-name snapshot, unit-price snapshot and quantity. |

### Relationship choices

- **Cart → CartItem:** one-to-many collection; each item references one cart through a many-to-one relationship.
- **Order → OrderItem:** one-to-many collection; each item references one order through a many-to-one relationship.
- **CartItem and OrderItem → Product:** many-to-one; different customers can select or purchase the same product.
- **Cart → User:** in the integrated model, a non-optional one-to-one relationship with unique `user_id` ensures at most one cart per user.
- **Order → User:** in the integrated model, a non-optional many-to-one relationship allows a user to place multiple orders.
- The item collections use cascade and orphan removal. Removing a cart item from its owning collection or clearing the cart removes the corresponding item rows when the persistence context is flushed. This does not delete the referenced Product.

The first version used numeric `userId` because the User entity did not yet exist. The later integration replaced those scalar fields with JPA associations while retaining numeric user IDs in request and response DTOs.

## 3. Monetary data and historical snapshots

The cart is a live selection. Its displayed unit price comes from the current product, and line subtotals and total price are calculated by `CartMapper`. Inventory is managed at checkout, while the cart displays the current catalog value.

At checkout, the backend re-reads the product and calculates the purchase from the current unit price, represented as `BigDecimal` rounded to two decimal places. `OrderItem` preserves the purchased name and unit price rather than deriving historical purchase amounts from a later catalog price. `Order.totalPrice` and `OrderItem.unitPrice` are mapped with precision 12 and scale 2. Each line also keeps its product association for stock restoration.

This distinction is important: an edited product price or name can affect a future cart/checkout, but should not rewrite the recorded item snapshot of an existing order.

## 4. Persistence and API boundaries

The application uses MySQL and Hibernate with `spring.jpa.hibernate.ddl-auto=update` to manage the mapped schema. Cart and Order work with the shared Product and User entities through Spring Data JPA repositories.

DTOs expose the required IDs, item descriptions, quantities and totals instead of serializing entity graphs. In the integrated version, `CartItemDTO.imageUrl` is an additional field supplied by the catalog/image integration; it is not part of the original Cart business logic.

## 5. Design rationale

- Use one service per operation to keep the business actions independently testable and consistent with the existing command/query abstraction.
- Keep stock modifications inside transactions, rather than performing several unrelated HTTP calls or trusting client-calculated totals.
- Use DTOs to make the REST contract explicit and protect against exposing persistence internals.
- Preserve order-line snapshots to separate historical purchase records from mutable product data.
- Use real MySQL integration tests for behavior that depends on persistence and locking rather than relying solely on mocks.

See [shopping cart](cart-module.md), [order lifecycle](order-module.md) and [transactions](transactions-and-concurrency.md) for the corresponding behavior.
