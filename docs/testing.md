# Testing and verification

## Test layers

- Java unit/service tests cover Product, Category, User, Cart, and Order
  operations using JUnit and Mockito.
- MVC/controller tests exercise request validation, controller behavior, and
  the standardized API error envelope.
- `OpenApiDocumentationTest` checks generated metadata, endpoint paths,
  schemas/examples, error responses, Swagger UI, and YAML.
- MySQL-backed tests cover persistence, checkout rollback, order workflow, and
  concurrent checkout. `OrderConcurrencyIntegrationTest` coordinates
  simultaneous buyers for one last-stock item and for two limited products.
- Frontend Vitest/React Testing Library tests cover API clients, route/page
  behavior, user/cart state, checkout/order workflows, and admin management.

## Commands

Run backend commands from the repository root:

```powershell
.\mvnw.cmd clean compile
.\mvnw.cmd test
.\mvnw.cmd "-Dtest=UserServiceTest,UserControllerTest" test
.\mvnw.cmd "-Dtest=OpenApiDocumentationTest" test
.\mvnw.cmd "-Dtest=CartPersistenceIntegrationTest,OrderPersistenceIntegrationTest,CheckoutRollbackIntegrationTest,OrderConcurrencyIntegrationTest,OrderWorkflowIntegrationTest" test
```

The database integration tests use `cw_test`, the `cart-test` profile, and
`CART_TEST_DB_USERNAME` / `CART_TEST_DB_PASSWORD`. They are conditionally
skipped when the password is absent. Never point them at the development
database.

Run frontend commands from `frontend/`:

```powershell
npm ci
npm run lint
npm test
npm run build
```

The optional demo-catalog writer is not part of automated tests; see
[demo guide](demo-guide.md). Do not run mutation demos against a shared or
production database.

## Final-review run status

This audit could not produce fresh full-suite results:

- `npm ci` was attempted but Windows denied unlinking
  `frontend/node_modules/@rolldown/binding-win32-x64-msvc/rolldown-binding.win32-x64-msvc.node`
  (`EPERM`). The subsequent lint, test, and build commands could not find
  `eslint`, `vitest`, or `vite`. No alternate installer or permission
  workaround was attempted.
- The earlier Maven Wrapper probe returned `Access is denied`; the backend
  compile/test commands were not rerun.
- The MySQL probe was blocked by the sandbox, required credential variables
  were unset, and the backend was not listening at `localhost:8080`. No
  database mutation or live API workflow was performed.
- A prior generated frontend runtime snapshot records 72 passing tests and a
  failed homepage probe because another Vite process held port 5173. This is
  historical evidence, not a result of this audit. Earlier task reports and
  README snapshots also report differing suite counts, so none is claimed as
  the current baseline.

Re-run the commands above in a machine/session with the required sandbox
access, Java/Maven execution, MySQL service, and isolated test credentials.
Until then, readiness is conditional; checkout, rollback, concurrency, and
live desktop/mobile behavior have not been independently reverified here.
