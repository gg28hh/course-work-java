# Database model

The diagram below is derived from the JPA entity mappings in the repository.
It is **not** a live export of the local MySQL schema: database credentials
were unavailable during the final-review audit, so physical tables and
constraints could not be inspected.

```mermaid
erDiagram
    USERS ||--o| CARTS : owns
    USERS ||--o{ CUSTOMER_ORDERS : places
    CARTS ||--o{ CART_ITEMS : contains
    PRODUCT ||--o{ CART_ITEMS : includes
    CUSTOMER_ORDERS ||--o{ ORDER_ITEMS : contains
    PRODUCT ||--o{ ORDER_ITEMS : references
    PRODUCT ||--o{ PRODUCT_CATEGORIES : classified_by
    CATEGORY ||--o{ PRODUCT_CATEGORIES : classifies
```

## Entity tables and important columns

| Table | Important columns and constraints |
|---|---|
| `users` | `id` generated primary key; required `first_name`, `last_name`, `email`; unique `email`; immutable `created_at`. |
| `product` | Generated `id`; required name, description, non-negative price and stock at the API boundary. `stock_quantity = 0` is valid. |
| `category` | Generated `id`; required, unique `name`; optional description. |
| `product_categories` | Join table for the Product–Category many-to-many association (`product_id`, `category_id`). |
| `carts` | Generated `id`; required unique `user_id` foreign key, enforcing at most one cart per user. |
| `cart_items` | Generated `id`; required `cart_id`, `product_id`, positive quantity; unique cart/product pair. |
| `customer_orders` | Generated `id`; required `user_id`, string `status`, `total_price` (`DECIMAL(12,2)`), and `created_at`. |
| `order_items` | Generated `id`; required `order_id`, `product_id`, product-name and unit-price snapshots, and positive quantity. |

Cart and Order own their child collections with cascade and orphan removal.
Order items preserve the purchased product name and price, while retaining a
product reference. The Product–Category join is owned by Product. The
`product_categories` names are the mapping's join-table names; inspect the
actual MySQL schema before relying on physical index/foreign-key names.

## Initialization and migration cautions

The application and test profile both set `spring.jpa.hibernate.ddl-auto=update`.
Hibernate may create/update mapped tables after connecting, but this is not a
substitute for a reviewed migration. The application database is `cw`; the
integration-test database is `cw_test` at `127.0.0.1:3306`. Keep them separate.

Before upgrading an existing database, inspect orphaned `carts.user_id` and
`customer_orders.user_id` values and duplicate cart owners. The read-only
preflight SQL and safe credential setup are in [README2.md](../README2.md).
Do not delete or invent user/order data to satisfy a foreign key.
