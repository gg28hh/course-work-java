# Cart & Order modules — Student 2

**Project:** Java coursework online store  
**Original development:** Student 2 — Orders & Business Logic ([`paula175`](https://github.com/paula175))  
**Original contribution:** [Pull Request #1](https://github.com/gg28hh/course-work-java/pull/1), merged into `main` on 20 November 2026  
**Reviewed baseline:** [`258544f`](https://github.com/gg28hh/course-work-java/tree/258544f2a100aa499aee966a00083f01fce9818d), reviewed on 2 January 2027

## Purpose and scope

The Cart and Order modules implement the backend purchasing workflow of the online store, from selecting products to placing an order and managing its lifecycle. The essential business requirement is that a purchase must be consistent across the shopping cart, order records and product inventory, including when multiple customers compete for limited stock.

The original implementation comprised four persistent entities, cart operations, transactional checkout, order retrieval and status management, cancellation with inventory restoration, and automated tests of normal, invalid and concurrent purchase scenarios. It reused the existing Product module, shared command/query interfaces, Spring Boot architecture and MySQL persistence.

After PR #1 was merged, other team members integrated the User entity, request validation, OpenAPI documentation and the React frontend. The integrated version retains the original Cart and Order business logic. This module-specific documentation presents the original Student 2 contribution and its integration into the shared application.

## Documentation map

| Document | What it explains |
|---|---|
| [Architecture and data model](architecture.md) | Layer responsibilities, JPA entities, relationships, persistence and DTO boundaries. |
| [Shopping cart](cart-module.md) | Cart endpoints, individual services, quantities, stock checks and price calculation. |
| [Orders and lifecycle](order-module.md) | Checkout, snapshots, order retrieval, status transitions and cancellation. |
| [Transactions and concurrency](transactions-and-concurrency.md) | Custom JPQL queries, pessimistic locking, lock ordering, rollback and competing buyers. |
| [Automated testing](testing.md) | Test strategy, original test inventory, expected business outcomes and reproducible execution instructions. |
| [Development history](development-history.md) | Original PR evidence, later integration commits, changed/unchanged files and contribution boundaries. |

## Original work by task

| Assigned task | Delivered work |
|---|---|
| Cart & Order Entities | `Cart`, `CartItem`, `Order`, `OrderItem`, `OrderStatus` and persistence mappings. |
| Shopping Cart API | Get cart, add/update/remove item, clear cart, DTO totals and stock/quantity validation. |
| Order Checkout & Stock Transactions | Transactional inventory deduction, pessimistic locking, order creation, item snapshots and cart clearing. |
| Order Status Management | Order retrieval, allowed state transitions, cancellation, transactional inventory restoration and repeat-status protection. |
| Concurrent Purchase Integration Tests | Two customers competing for the last unit and for two limited-stock products. |
| Checkout Edge Cases & Additional Tests | Unit, controller and MySQL integration tests for invalid input, persistence, rollback and order workflow. |

## Source locations

- [Cart production code](../../src/main/java/com/example/cw/cart)
- [Order production code](../../src/main/java/com/example/cw/order)
- [Cart tests](../../src/test/java/com/example/cw/cart)
- [Order tests](../../src/test/java/com/example/cw/order)
- [MySQL test profile](../../src/test/resources/application-cart-test.properties)
- [Original PR files](https://github.com/gg28hh/course-work-java/pull/1/files) and [original commits](https://github.com/gg28hh/course-work-java/pull/1/commits)

## Relationship to team documentation

This module-specific supplement complements the shared [project README](../../README.md), [architecture](../architecture.md), [database model](../database-erd.md), [REST API reference](../api-reference.md), [testing guide](../testing.md), [coursework compliance](../coursework-compliance.md) and [demo guide](../demo-guide.md). All source and test links refer to the shared repository.

## Testing contribution

The original development included unit, controller and MySQL integration tests for the Cart and Order modules, including simultaneous purchase attempts and transaction rollback. The Student 2 completion report for the original project snapshot recorded 114 successful project tests, with zero failures, errors or skipped tests and a successful Maven build. See [automated testing](testing.md) for the test inventory, scenarios and execution instructions.
