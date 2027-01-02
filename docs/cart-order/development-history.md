# Development history and contribution traceability

[Cart & Order overview](README.md)

## 1. Original Student 2 contribution

**Role:** Orders & Business Logic — Cart and Order backend modules and tests  
**GitHub contributor:** [`paula175`](https://github.com/paula175)  
**Original development branch:** `feature/order-entities`  
**Pull request:** [#1 — feat: implement Cart and Order modules with tests](https://github.com/gg28hh/course-work-java/pull/1)

The original contribution was merged into `main` by `gg28hh` on 20 November 2026. The PR contains 23 commits attributed to `paula175` and 50 changed files, with 4,812 additions and 5 deletions. The file count covers 32 production module files, 16 module test files and 2 shared test configuration files.

| Evidence | Reference |
|---|---|
| Original pull request and merge status | [PR #1](https://github.com/gg28hh/course-work-java/pull/1) |
| Original author's 23-commit history | [PR #1 commits](https://github.com/gg28hh/course-work-java/pull/1/commits) |
| Full file-by-file original contribution | [PR #1 files](https://github.com/gg28hh/course-work-java/pull/1/files) |
| Original branch's final commit | [`e79bb44`](https://github.com/gg28hh/course-work-java/commit/e79bb4451f6957424f0be9556dcfeb01f1950d2c) |
| Merge commit | [`3be2cfc`](https://github.com/gg28hh/course-work-java/commit/3be2cfcf97336f61bd65f4a4fdf583f13f1163da) |
| Integrated baseline reviewed on 2 Jan 2027 | [`258544f`](https://github.com/gg28hh/course-work-java/commit/258544f2a100aa499aee966a00083f01fce9818d) |
| Comparison since original merge | [Merge-to-baseline diff](https://github.com/gg28hh/course-work-java/compare/3be2cfcf97336f61bd65f4a4fdf583f13f1163da...258544f2a100aa499aee966a00083f01fce9818d) |

The original contribution is traceable through the PR commit list, changed-file list and merge commit. GitHub file History and Blame provide additional line- and file-level context for team integration.

## 2. Original production-file inventory

Relative to `src/main/java/com/example/cw`, the original PR added the following domain files.

| Cart (16 files) | Order (16 files) |
|---|---|
| `CartController.java` | `OrderController.java` |
| `CartRepository.java` | `OrderRepository.java` |
| `CartItemRepository.java` | `OrderItemRepository.java` |
| `mapper/CartMapper.java` | `OrderProductRepository.java` |
| `model/Cart.java` | `mapper/OrderMapper.java` |
| `model/CartItem.java` | `model/Order.java` |
| `model/CartDTO.java` | `model/OrderItem.java` |
| `model/CartItemDTO.java` | `model/OrderDTO.java` |
| `model/AddCartItemCommand.java` | `model/OrderItemDTO.java` |
| `model/UpdateCartItemCommand.java` | `model/OrderStatus.java` |
| `model/RemoveCartItemCommand.java` | `model/CheckoutOrderCommand.java` |
| `services/GetCartService.java` | `model/UpdateOrderStatusCommand.java` |
| `services/AddCartItemService.java` | `services/CheckoutOrderService.java` |
| `services/UpdateCartItemService.java` | `services/GetOrderService.java` |
| `services/RemoveCartItemService.java` | `services/GetOrdersService.java` |
| `services/ClearCartService.java` | `services/UpdateOrderStatusService.java` |

The original test contribution is listed in [testing.md](testing.md). The Cart and Order modules integrate with the Product, Category and User domains and the frontend developed by the project team.

## 3. Subsequent shared integration

The following commit-level record separates the original implementation from later team changes identified by comparing PR #1's merge with the reviewed main baseline.

| Contributor | Commit | Relevant later changes |
|---|---|---|
| `LubenStefano` | [`78fd3a4`](https://github.com/gg28hh/course-work-java/commit/78fd3a4995d76f569465f257703699cf28facc66) | Replaced the numeric owner field in the Cart and Order entities with a real User association; updated the affected repositories, mappers and services to look up users. |
| `LubenStefano` | [`c1fffc8`](https://github.com/gg28hh/course-work-java/commit/c1fffc8a04745a10cc93e8d12514d6defc63aee2) | Adapted Cart/Order tests and fixtures to the User integration; added relevant missing-user checks. |
| `LubenStefano` | [`0f9e7a4`](https://github.com/gg28hh/course-work-java/commit/0f9e7a486f1d5f75956a6ae27289aea58b021b4c) | Added Jakarta request validation and improvements to shared error handling. |
| `LubenStefano` | [`07343d8`](https://github.com/gg28hh/course-work-java/commit/07343d821cdd3b5fe5f66606e3855f313894d9a7) | Complementary validation/controller/error tests and code improvements. |
| `LubenStefano` | [`1a52b11`](https://github.com/gg28hh/course-work-java/commit/1a52b113ccaaf17c3575b1f896df6f671862d0dd) | Added OpenAPI documentation to controllers/DTOs/statuses, with shared configuration and documentation tests. |
| `LubenStefano` | [`964431a`](https://github.com/gg28hh/course-work-java/commit/964431a592bd9cd6b03c5c3bce396b9d4ff7fa33) | Frontend integration for cart, checkout and orders and corresponding UI tests. |
| `gg28hh` | [`8fcacc7`](https://github.com/gg28hh/course-work-java/commit/8fcacc7958b876f9bf185bfc9d3223d8174b50dc) | Catalog image support, including `imageUrl` in CartItemDTO and mapping in CartMapper, and additional catalog seed script. |
| `gg28hh` | [`258544f`](https://github.com/gg28hh/course-work-java/commit/258544f2a100aa499aee966a00083f01fce9818d) | Merged the home-decor catalog PR #2. |

These are selected relevant commits, not the full project history.

## 4. File-level comparison

For the reviewed baseline, the merge-to-baseline comparison shows a net change in 20 of the 32 original production domain files; 12 show no net change between these two snapshots. All 16 module test files show changes, primarily due to the later User integration. The two shared test configuration files show no net change between the compared snapshots.

The following production files show no net change in that comparison:

| Cart (5 files) | Order (7 files) |
|---|---|
| `CartItemRepository.java` | `OrderItemRepository.java` |
| `model/CartItem.java` | `OrderProductRepository.java` |
| `model/AddCartItemCommand.java` | `model/OrderItem.java` |
| `model/RemoveCartItemCommand.java` | `model/CheckoutOrderCommand.java` |
| `model/UpdateCartItemCommand.java` | `model/UpdateOrderStatusCommand.java` |
| — | `services/GetOrderService.java` |
| — | `services/UpdateOrderStatusService.java` |

The comparison describes the net difference between the two recorded snapshots. The original implementation and subsequent integration remain traceable through their respective commits.

## 5. What was preserved from the original implementation?

- Cart operations, item accumulation/replacement/removal and totals.
- Order checkout and its database transaction, ordered product-lock acquisition, stock checks/deduction, and cart clearing.
- Item-name and unit-price snapshots.
- Order status transition rules and cancellation, including locking and prevention of repeat stock restoration.
- Automated checkout, rollback and concurrent purchase scenarios, adapted to the integrated User entity.

The original six-task scope and its history are identifiable in PR #1. The integrated application builds on the original purchasing workflow and the subsequent contributions of the project team.

## 6. Reproducing the history locally

From the repository root, these read-only Git commands provide the evidence without changing the working tree:

```powershell
git show --stat 3be2cfc
git log --format="%h %an <%ae> %s" 3be2cfc^1..3be2cfc^2
git diff --stat 3be2cfc..258544f -- src/main/java/com/example/cw/cart src/main/java/com/example/cw/order src/test/java/com/example/cw/cart src/test/java/com/example/cw/order
git log --oneline -- src/main/java/com/example/cw/cart src/main/java/com/example/cw/order
git log --oneline -- src/main/java/com/example/cw/order/services/CheckoutOrderService.java
```

Use the original PR commit list for GitHub-account-level attribution; the local Git log contains commit author metadata and is complementary evidence.
