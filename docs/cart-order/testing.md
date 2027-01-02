# Automated testing

[Cart & Order overview](README.md) · [Transactions and concurrency](transactions-and-concurrency.md)

## 1. Test strategy

The original contribution uses JUnit, Mockito and Spring Boot Test to verify different layers of the application. Unit tests isolate business rules and repository interactions. Controller tests verify the HTTP-facing contracts. Integration tests connect to a dedicated MySQL database to exercise persistence, transactions and database locks.

The original PR contains 16 Cart/Order test classes (7 for Cart, 9 for Order) and changes two shared test configuration files. Later User integration adapted these tests for the actual User entity and added missing-user/validation coverage. Together, the test layers document both normal purchasing behavior and the business rules applied to invalid requests.

## 2. Original test inventory

Source: [PR #1 files](https://github.com/gg28hh/course-work-java/pull/1/files). Test files remain under the [Cart tests](../../src/test/java/com/example/cw/cart) and [Order tests](../../src/test/java/com/example/cw/order) packages.

| Test class | Layer | Main behavior under test |
|---|---|---|
| `CartControllerTest` | Controller | Cart route contracts, operation responses and invalid inputs. |
| `GetCartServiceTest` | Unit | Locate the cart or handle invalid/missing identifiers/cart. |
| `AddCartItemServiceTest` | Unit | New cart/item, quantity accumulation, missing products, invalid quantities and insufficient stock. |
| `UpdateCartItemServiceTest` | Unit | Set an existing line's quantity, stock checks and invalid/missing records. |
| `RemoveCartItemServiceTest` | Unit | Remove a line and handle invalid/missing records. |
| `ClearCartServiceTest` | Unit | Clear existing items, validate input and handle missing cart. |
| `CartPersistenceIntegrationTest` | MySQL integration | Cart and item persistence and relationship behavior. |
| `OrderControllerTest` | Controller | Checkout, retrieve and update-status route contracts. |
| `CheckoutOrderServiceTest` | Unit | Successful checkout, validation, missing/empty cart, product/stock checks and order totals. |
| `GetOrderServiceTest` | Unit | Retrieve one order or handle absent/invalid order ID. |
| `GetOrdersServiceTest` | Unit | Retrieve orders for a selected user. |
| `UpdateOrderStatusServiceTest` | Unit | Valid and invalid transitions, cancellation, restoration and repeated status. |
| `OrderPersistenceIntegrationTest` | MySQL integration | Persist and retrieve order/item mappings and snapshots. |
| `OrderWorkflowIntegrationTest` | MySQL integration | Order lifecycle, checkout and cancellation workflow. |
| `CheckoutRollbackIntegrationTest` | MySQL integration | Failed later line: rollback earlier stock changes, preserve cart and avoid a partial order. |
| `OrderConcurrencyIntegrationTest` | MySQL integration | Simultaneous buyers competing for one last-stock product and two limited-stock products. |

The shared `CwApplicationTests.java` and `application-cart-test.properties` were also part of PR #1. The following sections describe the scenarios and the setup used to exercise them.

## 3. Integration-test setup

The checked-in profile [`application-cart-test.properties`](../../src/test/resources/application-cart-test.properties) uses:

| Setting | Value |
|---|---|
| Spring profile | `cart-test` |
| JDBC URL | `jdbc:mysql://127.0.0.1:3306/cw_test` |
| Username | `CART_TEST_DB_USERNAME` (defaults to `cw_cart_test`) |
| Password | `CART_TEST_DB_PASSWORD` |
| Hibernate schema management | `update` |

Provision the separate `cw_test` database and a dedicated MySQL test account with the required privileges on that database. The isolated test database allows the integration suite to create and modify its fixtures independently of the development database `cw`.

Use JDK 17 or newer, the Maven Wrapper, and a running MySQL server reachable at the configured test host/port. In a Windows PowerShell terminal in the repository root:

```powershell
java -version
.\mvnw.cmd -version

$env:CART_TEST_DB_USERNAME = "cw_cart_test"
$env:CART_TEST_DB_PASSWORD = [System.Net.NetworkCredential]::new(
    "", (Read-Host "MySQL test password" -AsSecureString)
).Password

.\mvnw.cmd clean test
```

The secure prompt supplies the test account password locally via an environment variable. Adjust the username to the dedicated test account. The application uses its own `DB_USERNAME` and `DB_PASSWORD` settings.

To focus on the Cart and Order service/controller tests without the MySQL integration classes:

```powershell
.\mvnw.cmd "-Dtest=CartControllerTest,GetCartServiceTest,AddCartItemServiceTest,UpdateCartItemServiceTest,RemoveCartItemServiceTest,ClearCartServiceTest,OrderControllerTest,CheckoutOrderServiceTest,GetOrderServiceTest,GetOrdersServiceTest,UpdateOrderStatusServiceTest" test
```

To explicitly execute the five MySQL integration classes:

```powershell
.\mvnw.cmd "-Dtest=CartPersistenceIntegrationTest,OrderPersistenceIntegrationTest,OrderWorkflowIntegrationTest,CheckoutRollbackIntegrationTest,OrderConcurrencyIntegrationTest" test
```

On Linux/macOS, use `./mvnw` and the corresponding shell environment-variable syntax.

Set `CART_TEST_DB_USERNAME` and `CART_TEST_DB_PASSWORD` to enable the dedicated MySQL-backed integration-test configuration, as described in the shared [testing guide](../testing.md).

Maven Surefire writes detailed test reports to `target/surefire-reports`, including the individual test results and counts for failures, errors and skipped tests. The five MySQL integration classes provide the persistence and transactional test results.

Remove the temporary password variable when finished:

```powershell
Remove-Item Env:CART_TEST_DB_PASSWORD -ErrorAction SilentlyContinue
```

The test settings use environment variables to separate database credentials from the checked-in source code.

## 4. Business scenarios covered by the tests

| Scenario | Expected behavior asserted by the tests |
|---|---|
| Adding a product to a cart | Create or update the cart item and return the resulting cart. |
| Changing and removing products | Apply the requested item operation and recalculate cart totals. |
| Invalid or excessive quantities | Reject the input according to the business rules. |
| Cart and order persistence | Save and retrieve entity relationships correctly through JPA and MySQL. |
| Valid checkout | Persist the order and purchased items, decrease stock and clear the cart. |
| Empty cart or insufficient stock | Reject checkout without creating a successful purchase. |
| Invalid status transition | Preserve the existing order status and reject the change. |
| Permitted cancellation | Restore purchased quantities and update the order status. |
| Repeated cancellation | Return the existing status without restoring stock twice. |
| Failed checkout after an earlier line | Roll back the inventory changes, preserve cart content and avoid a partial order. |
| Concurrent purchase of the last unit | Only one purchase succeeds; available stock is not oversold. |
| Concurrent purchases of two limited-stock products | One complete purchase succeeds and the other cart is preserved. |

The dedicated rollback and concurrency scenarios are described in [transactions and concurrency](transactions-and-concurrency.md).

## 5. Original development test results

The Student 2 completion report for PR #1 recorded the following project-wide result at the conclusion of the original development:

| Result | Reported value |
|---|---:|
| Tests executed | 114 |
| Failures | 0 |
| Errors | 0 |
| Skipped | 0 |
| Maven build | BUILD SUCCESS |

The original report also recorded successful application startup and an HTTP request to the Order API. These figures refer specifically to the original development snapshot associated with [PR #1](https://github.com/gg28hh/course-work-java/pull/1).

The [PR file list](https://github.com/gg28hh/course-work-java/pull/1/files) and [development history](development-history.md) provide traceability for the original test implementation. For project-wide instructions, including the other modules and frontend, refer to the shared [testing guide](../testing.md).
