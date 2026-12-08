# Course Work Java: Local Setup Guide

> **Final-review note:** The verification details further below are historical
> workstation snapshots, not results from the current final-review run. See
> [Testing and verification status](docs/testing.md) for the latest attempted
> checks and known blockers.

This guide describes the existing Spring Boot and MySQL application. Run all commands from the repository root, the directory containing `pom.xml`.

## Required software

- **JDK 17 or newer.** The project targets Java 17 (`<java.version>17</java.version>` in `pom.xml`). Spring Boot 4.1 requires Java 17 or newer and Maven 3.6.3 or newer. The local machine used to verify this guide has Temurin JDK 25.0.5 installed, which is within the Spring Boot 4.1 line's supported Java range.
- **Maven:** the Maven Wrapper is configured to download and use Apache Maven 3.9.9. A separate Maven installation is not required when using `mvnw.cmd` or `./mvnw`.
- **MySQL Server**. The project configuration does not pin a MySQL Server version. Install and start a local MySQL server listening on port `3306`.
- **MySQL downloads:** use the official [MySQL Installer for Windows](https://dev.mysql.com/downloads/installer/) or the official [MySQL Community Server downloads](https://dev.mysql.com/downloads/mysql/) for macOS.
- **MySQL Workbench** (optional). It provides a graphical way to run the SQL below and inspect tables.
- **Git** to clone the repository.
- **VS Code extensions** (recommended): Extension Pack for Java and Spring Boot Extension Pack. The Java extension pack includes Java language support, debugging and test support; the Spring pack adds Spring project tools.

Check the installed Java version and the Maven version selected by the wrapper:

```powershell
java -version
.\mvnw.cmd -version
```

The Java version must be 17 or newer. The wrapper downloads Maven 3.9.9 on first use and caches it under the current user's `.m2\wrapper\dists` directory.

### Configure Java in Windows PowerShell

Set `JAVA_HOME` to the JDK installation root and prepend its `bin` directory
to `PATH` for the current PowerShell session (replace the example path with
the JDK installation path on your machine):

```powershell
$env:JAVA_HOME = "C:\Path\To\jdk-17"
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
java -version
javac -version
```

To make the same settings persistent for the current Windows user, run:

```powershell
$jdk = "C:\Path\To\jdk-17"
$javaBin = Join-Path $jdk "bin"
[Environment]::SetEnvironmentVariable("JAVA_HOME", $jdk, "User")
$userPath = [Environment]::GetEnvironmentVariable("Path", "User")
if (-not $userPath) { $userPath = "" }
if (($userPath -split ";") -notcontains $javaBin) {
    $newPath = (@($javaBin) + @($userPath -split ";" | Where-Object { $_ })) -join ";"
    [Environment]::SetEnvironmentVariable("Path", $newPath, "User")
}
```

Open a new PowerShell window after changing persistent variables. Confirm with `java -version` and `javac -version`.

## Clone the project

### Windows PowerShell

```powershell
git clone <repository-url> course-work-java
Set-Location .\course-work-java
```

### macOS Terminal

```bash
git clone <repository-url> course-work-java
cd course-work-java
```

Replace `<repository-url>` with the clone URL supplied for the course. The following commands assume the current directory is the cloned repository root.

## Database setup

The application uses these verified MySQL settings:

| Purpose | Database | JDBC address | Username default | Password environment variable |
|---|---|---|---|---|
| Application | `cw` | `jdbc:mysql://localhost:3306/cw` | `root` (`DB_USERNAME` can override it) | `DB_PASSWORD` (required) |
| Tests | `cw_test` | `jdbc:mysql://127.0.0.1:3306/cw_test` | `cw_cart_test` (`CART_TEST_DB_USERNAME` can override it) | `CART_TEST_DB_PASSWORD` |

These settings are in `src/main/resources/application.properties` and `src/test/resources/application-cart-test.properties`. Do not use the development database for the integration tests: the tests write and update data in `cw_test`.

### Install and start MySQL

Install MySQL Server using the installer for your operating system, then start the MySQL service. The default local port used by this project is `3306`.

Typical service controls:

- **Windows PowerShell:** find the actual service name with `Get-Service | Where-Object { $_.Name -match 'mysql' -or $_.DisplayName -match 'mysql' }`, then start it with `Start-Service -Name 'MySQL80'` (replace `MySQL80` with the name found). Verify port 3306 with `Test-NetConnection localhost -Port 3306`.
- **Windows GUI:** use the Windows Services app to start the installed MySQL service (often named `MySQL80`; the actual service name depends on the installer).
- **macOS with Homebrew:** `brew services start mysql` (or start the installed MySQL service using the method chosen during installation).

Use the MySQL client or Workbench to connect as a local MySQL administrator and run these commands. `IF NOT EXISTS` avoids deleting or resetting existing databases and users. Replace the example password values with strong local-only passwords; use the same password for each account in its matching environment variable below. Existing account passwords are not changed by `CREATE USER IF NOT EXISTS`, so ensure the environment variable matches the existing account.

```sql
CREATE DATABASE IF NOT EXISTS cw
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE DATABASE IF NOT EXISTS cw_test
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'coursework_app'@'localhost'
  IDENTIFIED BY 'replace-with-a-local-app-password';
GRANT ALL PRIVILEGES ON cw.* TO 'coursework_app'@'localhost';

CREATE USER IF NOT EXISTS 'cw_cart_test'@'localhost'
  IDENTIFIED BY 'replace-with-a-local-test-password';
CREATE USER IF NOT EXISTS 'cw_cart_test'@'127.0.0.1'
  IDENTIFIED BY 'replace-with-a-local-test-password';
GRANT ALL PRIVILEGES ON cw_test.* TO 'cw_cart_test'@'localhost';
GRANT ALL PRIVILEGES ON cw_test.* TO 'cw_cart_test'@'127.0.0.1';
```

The application defaults to `root` for `DB_USERNAME`, but the SQL above creates a dedicated app account; set `DB_USERNAME=coursework_app` to use it. The test URL explicitly connects to `127.0.0.1`, which is why the SQL grants access to both `localhost` and `127.0.0.1`. If an existing account's password must be changed, use `ALTER USER` explicitly; these commands do not change it.

Hibernate is configured with `spring.jpa.hibernate.ddl-auto=update`; when the application or tests connect, Hibernate creates or updates the entity tables. There is no separate schema initialization script or migration tool configured.

### Cart and Order user relationship migration

Cart and Order now reference rows in `users` through their existing `user_id` columns. A cart has a unique user ID and a foreign key to `users.id`; orders have a foreign key to `users.id` but are not unique by user. The REST API still accepts and returns numerical `userId` values. Cart and checkout operations now return HTTP `404` for an ID that does not identify a User.

Before starting the updated application against an existing `cw` or `cw_test` database, inspect both databases for orphaned references. Run these read-only queries while connected to each database:

```sql
SELECT c.id, c.user_id
FROM carts c
LEFT JOIN users u ON u.id = c.user_id
WHERE u.id IS NULL;

SELECT o.id, o.user_id
FROM customer_orders o
LEFT JOIN users u ON u.id = o.user_id
WHERE u.id IS NULL;

SELECT user_id, COUNT(*) AS cart_count
FROM carts
GROUP BY user_id
HAVING COUNT(*) > 1;
```

All three queries must return no rows before Hibernate can safely add the foreign keys and enforce the one-cart-per-user constraint. The cart uniqueness constraint already exists in the original mapping; the last query is a preflight check for existing data.

Do not delete or reset rows to make these checks pass. If orphaned IDs are found, stop before launching the updated application, take a database backup, and resolve each ID using an approved, authoritative User mapping. Only restore or associate genuine user records; do not create placeholder users or discard orders. Confirm the affected records and migration plan before applying data changes. Hibernate's `update` setting does not repair orphaned data, and there is no migration tool in this project. Repeat the checks against `cw_test` independently; integration fixtures now create real test User rows and remove those rows only as part of their own isolated test cleanup.

### Set local credentials without committing them

Set environment variables in the terminal session that will run the application or tests. Do not put real passwords in source files or commit them.

**Windows PowerShell, application:**

```powershell
$env:DB_USERNAME = "coursework_app"
$env:DB_PASSWORD = "replace-with-a-local-app-password"
```

**Windows PowerShell, tests:**

```powershell
$env:CART_TEST_DB_USERNAME = "cw_cart_test"
$env:CART_TEST_DB_PASSWORD = "replace-with-a-local-test-password"
```

**macOS Terminal, application:**

```bash
export DB_USERNAME='coursework_app'
export DB_PASSWORD='replace-with-a-local-app-password'
```

**macOS Terminal, tests:**

```bash
export CART_TEST_DB_USERNAME='cw_cart_test'
export CART_TEST_DB_PASSWORD='replace-with-a-local-test-password'
```

`DB_USERNAME` defaults to `root`, but `DB_PASSWORD` has no default and must be set. The test username defaults to `cw_cart_test`, while the test password must be set for database-backed tests. The test context-load and MySQL integration test classes are skipped when `CART_TEST_DB_PASSWORD` is not set.

## Historical verification snapshot for this workstation

The following results describe an earlier workstation run only. They predate
the current final-review checks and must not be interpreted as a fresh build
or test result.

Verified on 2026-12-07:

- Temurin JDK `25.0.5.1` was present at `C:\Program Files\Eclipse Adoptium\jdk-25.0.5.10002-hotspot`, but Java was not on the original `PATH` and `JAVA_HOME` was unset. Builds succeeded after setting those variables for the PowerShell process.
- The repaired wrapper downloaded and ran Apache Maven `3.9.9`.
- `.\mvnw.cmd clean compile` succeeded and compiled all 78 main source files with Java release 17.
- The User test command passed 14 tests with zero failures, errors, or skips.
- The full suite passed: 128 tests reported, zero failures, zero errors, and 8 skipped. The skipped tests are database-gated; the test password was not configured.
- MySQL status was rechecked on 2026-12-07: service `MySQL2610` is running and both `localhost:3306` and `127.0.0.1:3306` accept connections. The MySQL client is installed under `C:\Program Files\MySQL\MySQL Server 26.10\bin` but is not on PATH.
- `DB_USERNAME`, `DB_PASSWORD`, `CART_TEST_DB_USERNAME`, and `CART_TEST_DB_PASSWORD` were unset. A passwordless local `root` connection was denied, so the presence/separation of `cw` and `cw_test` could not be verified and no SQL was run.
- The application and HTTP endpoints have not yet been verified against MySQL. A prior Java debugger launch attempt failed during its own Maven build step; the Maven Wrapper build and tests listed above succeeded independently.

## Compile and run the application

The application has no explicit `server.port` setting, so Spring Boot uses port **8080**. Its local base address is `http://localhost:8080`.

### Compile

After configuring a JDK and adding the `cw` database, run:

**Windows PowerShell:**

```powershell
.\mvnw.cmd clean compile
```

**macOS Terminal:**

```bash
./mvnw clean compile
```

### Start with Maven

Set `DB_USERNAME` and `DB_PASSWORD` as described above, then run:

**Windows PowerShell:**

```powershell
.\mvnw.cmd spring-boot:run
```

**macOS Terminal:**

```bash
./mvnw spring-boot:run
```

Keep the terminal open while the application is running. A successful startup message from Spring Boot indicates the server has started. In another terminal, confirm it responds:

```text
curl -i http://localhost:8080/users
```

With an empty database, the User endpoint returns HTTP `200` and an empty JSON array (`[]`).

### Run `CwApplication.java` from VS Code

1. Open the repository root in VS Code.
2. Set `DB_USERNAME` and `DB_PASSWORD` in the environment used to launch VS Code. Alternatively, configure these variables in a local VS Code Java launch configuration and keep that local configuration out of Git.
3. Open `src/main/java/com/example/cw/CwApplication.java`.
4. Use the Java **Run** action above its `main` method.

The application still needs the `cw` database and credentials when started this way. Do not run only the Java source file as a plain `java CwApplication.java` command; it depends on Maven-managed libraries.

## Run automated tests

Run commands from the repository root.

### Entire test suite

**Windows PowerShell:**

```powershell
.\mvnw.cmd test
```

**macOS Terminal:**

```bash
./mvnw test
```

Without `CART_TEST_DB_PASSWORD`, database integration tests and the application context-load test are skipped by the existing environment-variable conditions. With the test database and credentials set, they run against `cw_test`.

### User module tests only

**Windows PowerShell:**

```powershell
.\mvnw.cmd "-Dtest=UserServiceTest,UserControllerTest" test
```

**macOS Terminal:**

```bash
./mvnw "-Dtest=UserServiceTest,UserControllerTest" test
```

These User service and web-layer tests use Mockito and Spring MVC test support and do not require a live MySQL server.

### Existing Cart and Order MySQL integration tests

Create `cw_test`, grant the test user access, and set `CART_TEST_DB_USERNAME` and `CART_TEST_DB_PASSWORD` before running:

**Windows PowerShell:**

```powershell
.\mvnw.cmd "-Dtest=CartPersistenceIntegrationTest,OrderPersistenceIntegrationTest,CheckoutRollbackIntegrationTest,OrderConcurrencyIntegrationTest,OrderWorkflowIntegrationTest" test
```

**macOS Terminal:**

```bash
./mvnw "-Dtest=CartPersistenceIntegrationTest,OrderPersistenceIntegrationTest,CheckoutRollbackIntegrationTest,OrderConcurrencyIntegrationTest,OrderWorkflowIntegrationTest" test
```

The integration tests are tagged with the `cart-test` profile and configure the test database in `application-cart-test.properties`. Keep the test database separate; the tests persist records and may update product stock.

## Manually test the User API

All examples use `http://localhost:8080`.

The `curl` examples below use Bash syntax (macOS Terminal or Git Bash on Windows). A PowerShell alternative for the User API follows them.

Create a user (successful response: HTTP `201`):

```bash
curl -i -X POST http://localhost:8080/users \
  -H "Content-Type: application/json" \
  -d '{"firstName":"Ada","lastName":"Lovelace","email":"Ada@example.com"}'
```

The response includes the generated `id`, normalized lowercase `email`, and `createdAt`. Use the returned ID below:

```bash
curl -i http://localhost:8080/users
curl -i http://localhost:8080/users/1
```

Update a user (successful response: HTTP `200`):

```bash
curl -i -X PUT http://localhost:8080/users/1 \
  -H "Content-Type: application/json" \
  -d '{"firstName":"Augusta","lastName":"King","email":"augusta@example.com"}'
```

Invalid or missing request fields return HTTP `400`; a duplicate email returns HTTP `409`; an unknown user ID returns HTTP `404`.

**Windows PowerShell alternative:**

```powershell
$created = Invoke-RestMethod -Method Post -Uri "http://localhost:8080/users" `
  -ContentType "application/json" `
  -Body (@{ firstName = "Ada"; lastName = "Lovelace"; email = "Ada@example.com" } | ConvertTo-Json)
$created
Invoke-RestMethod -Uri "http://localhost:8080/users"
Invoke-RestMethod -Uri "http://localhost:8080/users/$($created.id)"
```

Update the created user:

```powershell
Invoke-RestMethod -Method Put -Uri "http://localhost:8080/users/$($created.id)" `
  -ContentType "application/json" `
  -Body (@{ firstName = "Augusta"; lastName = "King"; email = "augusta@example.com" } | ConvertTo-Json)
```

## Existing Product, Cart, and Order endpoint examples

Cart and Order continue to accept numerical `userId` values, but those IDs must now identify a persisted User. Create a User first and use its numeric `id` in these examples.

Create a product (its description must be at least 15 characters; successful response: HTTP `201`):

```bash
curl -i -X POST http://localhost:8080/product \
  -H "Content-Type: application/json" \
  -d '{"name":"Coursework Mug","description":"A durable ceramic mug for daily use.","price":12.50,"stockQuantity":10}'
```

Browse products or fetch the product created above:

```bash
curl -i "http://localhost:8080/products"
curl -i http://localhost:8080/product/1
```

Add a product to user 1's cart (use a real product ID; successful response: HTTP `200`), then read the cart:

```bash
curl -i -X POST http://localhost:8080/api/cart/items \
  -H "Content-Type: application/json" \
  -d '{"userId":1,"productId":1,"quantity":2}'
curl -i http://localhost:8080/api/cart/1
```

Checkout the cart (successful response: HTTP `201`) and list that user's orders:

```bash
curl -i -X POST http://localhost:8080/api/orders/checkout \
  -H "Content-Type: application/json" \
  -d '{"userId":1}'
curl -i "http://localhost:8080/api/orders?userId=1"
```

Other existing operations include:

- `PUT /api/cart/items` with `{"userId":1,"productId":1,"quantity":3}` to change a cart line.
- `DELETE /api/cart/items?userId=1&productId=1` to remove a cart line.
- `DELETE /api/cart/1/items` to clear a cart.
- `GET /api/orders/{orderId}` to retrieve an order.
- `PATCH /api/orders/{orderId}/status` with a body such as `{"status":"CONFIRMED"}`. Valid statuses are `PENDING`, `CONFIRMED`, `SHIPPED`, `DELIVERED`, and `CANCELLED`.

## API error responses

Errors use a consistent JSON envelope. The existing `message` property remains
available for compatibility; the other properties add status, request, and
validation context.

Example validation error (`400 Bad Request`):

```json
{
  "timestamp": "2026-12-07T19:30:00Z",
  "status": 400,
  "error": "Bad Request",
  "message": "Request validation failed.",
  "path": "/users",
  "fieldErrors": {
    "email": ["must be a well-formed email address"],
    "firstName": ["First name is required!"]
  }
}
```

Each `fieldErrors` value is an array because a field can fail more than one
validation rule. Non-validation errors return an empty object for
`fieldErrors`. For example, requesting a user ID that does not exist returns
`404 Not Found`:

```json
{
  "timestamp": "2026-12-07T19:30:00Z",
  "status": 404,
  "error": "Not Found",
  "message": "User Not Found!",
  "path": "/users/999",
  "fieldErrors": {}
}
```

The API uses these status codes for common error cases:

- `400 Bad Request`: invalid fields, malformed JSON, invalid enum values,
  invalid IDs or quantities, and missing required request parameters.
- `404 Not Found`: requested Product, Category, User, or route does not exist.
- `409 Conflict`: duplicate User email, duplicate Category name, or a
  recognized database uniqueness/foreign-key conflict.
- `405 Method Not Allowed`: HTTP method is not supported; the response
  includes the `Allow` header.
- `415 Unsupported Media Type`: request content type is not supported; the
  response includes supported media types in the `Accept` header.
- `500 Internal Server Error`: unexpected application or infrastructure
  failure. The response message is generic; exception details are logged
  server-side and are not returned to the client.

This is an additive response-shape change: clients that read `message` can
continue doing so. Clients may use `status`, `error`, `path`, and
`fieldErrors` for structured handling. Do not rely on internal exception
messages for unexpected server errors.

## Swagger UI and OpenAPI

The backend uses `org.springdoc:springdoc-openapi-starter-webmvc-ui:3.2.0`.
This Spring Boot 4-compatible springdoc 3.x starter generates documentation
from the existing controllers, request validation, DTOs, and OpenAPI
annotations. The API metadata identifies the service as **E-Commerce REST
API**, version **1.0.0**. No authentication is implemented or configured.

Start the backend from the repository root with the application database
configured as described above:

```powershell
.\mvnw.cmd spring-boot:run
```

```bash
./mvnw spring-boot:run
```

The documentation is available at:

- Swagger UI: <http://localhost:8080/swagger-ui/index.html>
- OpenAPI JSON: <http://localhost:8080/v3/api-docs>
- OpenAPI YAML: <http://localhost:8080/v3/api-docs.yaml>

In Swagger UI, expand an operation, select **Try it out**, enter the required
path/query values or JSON body, and select **Execute**. Use IDs returned by
earlier requests: create a User and Product before creating a cart item or
checking out. The API accepts numeric IDs and does not require an
authorization token.

### Example Swagger UI workflow

1. In **Users**, execute `POST /users` with:

   ```json
   {
     "firstName": "Ada",
     "lastName": "Lovelace",
     "email": "ada@example.com"
   }
   ```

   Record the returned user `id`.
2. In **Categories**, optionally execute `POST /category` with a category
   name and description. Record its ID if you want to assign it to a product.
3. In **Products**, execute `POST /product` with valid product fields and
   `stockQuantity` greater than zero for checkout. Use an optional existing
   category reference such as `"categories": [{"id": 1}]`. Record the product
   ID.
4. Execute `GET /products` to browse or filter products. Pagination is
   zero-based, with page sizes from 1 to 100.
5. In **Cart**, execute `POST /api/cart/items` with the returned numeric IDs:

   ```json
   {
     "userId": 1,
     "productId": 1,
     "quantity": 2
   }
   ```

   Use `GET /api/cart/{userId}` to inspect the cart or
   `PUT /api/cart/items` to change the quantity.
6. In **Orders**, execute `POST /api/orders/checkout` with
   `{"userId": 1}`, then use `GET /api/orders?userId=1` to retrieve that
   user's orders. Order status values are `PENDING`, `CONFIRMED`, `SHIPPED`,
   `DELIVERED`, and `CANCELLED`.

The OpenAPI document describes validation and the standard `ErrorResponse`
shape. For unexpected failures, the response message is sanitized; internal
exception details are not part of the public API.

## Troubleshooting

- **`java` is not recognized / command not found:** install JDK 17, set `JAVA_HOME` to its installation directory, and add `%JAVA_HOME%\bin` (Windows) or `$JAVA_HOME/bin` (macOS) to `PATH`. Open a new terminal and check `java -version`.
- **Maven wrapper download fails:** check network/proxy access to Maven Central. Maven 3.9.9 is downloaded by the wrapper into the user's Maven cache; no global Maven installation is needed.
- **`mvn` is not recognized / command not found:** use `.\mvnw.cmd` on Windows or `./mvnw` on macOS; the project wrapper downloads Maven 3.9.9. A system Maven installation is optional.
- **`JAVA_HOME` or `PATH` is wrong:** confirm `JAVA_HOME` points to the JDK root (the directory containing `bin`), not to `bin` itself. Restart the terminal after changing Windows environment settings.
- **MySQL connection refused:** ensure MySQL Server is running and listening on port `3306`; verify the correct host (`localhost` for the app, `127.0.0.1` for the test profile).
- **Access denied / incorrect credentials:** set `DB_USERNAME` and `DB_PASSWORD` for application startup, or `CART_TEST_DB_USERNAME` and `CART_TEST_DB_PASSWORD` for the test profile. Check the matching MySQL user's host entry and grants.
- **Unknown database `cw` or `cw_test`:** create both databases using the SQL in Database setup. Hibernate creates entity tables but does not create the databases.
- **Port 8080 already in use:** stop the other local service using the port, then restart this application. The repository does not configure an alternate port.
- **Maven dependency download errors:** check network/proxy settings and try `.\mvnw.cmd -U test` (Windows) or `./mvnw -U test` (macOS) to refresh Maven's dependency metadata. Do not add a dependency version override unless the actual error shows it is needed.
- **Integration tests fail:** check MySQL is running, `cw_test` exists, the test user can connect from `127.0.0.1`, and the test environment variables are set. Keep development and test databases separate.

## React storefront

The React frontend lives in `frontend/` and is a separate Vite application. It
uses JavaScript and JSX, React Router, native Fetch, React Context for the
demonstration user selection, plain CSS, ESLint, Vitest, and React Testing
Library. It does not use a UI component framework.

### Requirements and installation

- Node.js **24 LTS** (24.23.0 or later within 24.x) or Node.js **26 or newer**.
- npm, included with Node.js.
- The Spring Boot backend and its MySQL database for live product/user data.

From the repository root, install the frontend dependencies:

```powershell
Set-Location .\frontend
Copy-Item .env.example .env.local
npm install
```

Equivalent macOS commands:

```bash
cd frontend
cp .env.example .env.local
npm install
```

`npm install` creates or updates `frontend/package-lock.json`. The lockfile
should be included with the frontend changes when it is generated in an
environment with Node/npm available. Do not commit `node_modules`, `dist`, or
local `.env` files.

### Development and verification

Start the backend on port `8080`, then run these commands from `frontend/`:

```bash
npm run dev
npm run lint
npm run test
npm run build
```

The Vite development server is available at
<http://localhost:5173>. `npm run test` runs Vitest once and exits. `npm run
build` creates the production assets in `frontend/dist/`.

The Vite development proxy forwards `/backend/...` to the backend after
removing the `/backend` prefix; for example, `/backend/products` is forwarded
to `http://localhost:8080/products`. The default settings are in
`.env.example`:

```dotenv
VITE_API_BASE_URL=/backend
VITE_BACKEND_ORIGIN=http://localhost:8080
```

Copy the example to `.env.local` for local overrides. These variables contain
URLs only; never put database credentials in frontend environment variables.
The development proxy does not exist in the production build. Set
`VITE_API_BASE_URL` at build time to the public backend base URL, or deploy a
reverse proxy that routes the frontend's API requests to Spring Boot.

The backend API modules cover the existing Product, Category, User, Cart, and
Order endpoints. Product search parameters are serialized without replacing
the backend's zero-based paging or sort-field rules. Backend HTTP errors keep
their safe message, status, path, and field-error arrays; empty responses,
including 204 and bodyless 404 responses, are handled without an unconditional
JSON parse.

### Frontend structure and current scope

```text
frontend/
├── src/
│   ├── api/             # Native Fetch client and endpoint modules
│   ├── assets/          # Local storefront illustration
│   ├── components/      # Shared layout, product, cart, and order UI
│   │   └── admin/       # Separate demonstration administration shell
│   ├── context/         # User and cart state providers
│   ├── hooks/           # User, cart, product, and category hooks
│   ├── pages/           # Storefront, profile, cart, checkout, order, and admin routes
│   ├── styles/          # Design tokens and responsive CSS
│   ├── test/            # Unit, storefront, and administration workflow tests
│   └── utils/           # Shared formatting and API-contract helpers
├── .env.example
├── eslint.config.js
├── package.json
└── vite.config.js
```

The visual system uses charcoal `#363636`, pastel blue `#BBCFFB`, pastel pink
`#F6D2DE`, off-white `#F9F4F7`, and the open-source Space Grotesk font. The
layout uses flat square-edged surfaces, oversized editorial headings,
responsive gutters, restrained pill buttons, visible keyboard focus, and
reduced-motion support.

The homepage previews real products from `GET /products`. The `/products`
route provides server-side name search (debounced by 300 ms), single-category
filtering, inclusive minimum/maximum price filtering, availability filtering,
sorting by the API-supported ID, name, or price fields, and zero-based
server-side pagination (shown to users starting at page 1). Catalogue state is
stored in the URL using `name`, `categoryId`, `minPrice`, `maxPrice`, `inStock`,
`sortBy`, `direction`, `page`, and `size`. Valid filter changes reset the page;
refresh and browser history restore the URL state.

The backend product page response contains `products` and `totalProducts`
only, so the frontend derives the number of pages from the selected page size.
Category responses contain `categories`, `totalCategories`, `currentPage`,
`totalPages`, and `pageSize`; the category browser and catalogue filter load
all category pages rather than presenting an incomplete first-page list.
`/categories` links each real category to `/products?categoryId=<id>`, and
`/products/:id` loads a product's actual description, price, and stock from
`GET /product/{id}`.

Product tiles and detail pages can add an item through
`POST /api/cart/items`, using the currently selected demonstration user's ID.
Select or create a real user in the profile page before adding. The shared cart
context loads that user's cart from `GET /api/cart/{userId}` and uses backend
responses as the source of truth; cart contents are not stored in localStorage.
The cart page supports quantity replacement through `PUT /api/cart/items`,
removing a product through `DELETE /api/cart/items`, and clearing the bag
through `DELETE /api/cart/{userId}/items` after confirmation. Out-of-stock
products cannot be added, and detail-page quantities must be positive whole
numbers within the currently reported stock.

Checkout is an explicit action on `/checkout`. It refreshes the selected
user's cart and submits `POST /api/orders/checkout` once. The returned order
ID is used to open its detail page; the frontend does not send a second cart
clear request. Order history uses `GET /api/orders?userId={userId}`, and an
individual order is read from `GET /api/orders/{orderId}`. Cancellation is
offered only for `PENDING` and `CONFIRMED` orders and uses
`PATCH /api/orders/{orderId}/status` with `{"status":"CANCELLED"}`. The backend
owns checkout stock checks, order snapshots, inventory restoration, and order
status rules.

The profile page can create a user with `POST /users`, update the selected
profile with `PUT /users/{id}`, select an existing user, or clear the current
selection. Only the selected numeric user ID is kept in localStorage; it is
verified with `GET /users/{id}` when the app is reopened. This user picker is
a coursework convenience, not authentication or authorization.

Product DTOs do not include image URLs or category relationships, so actual
products use the existing labelled local image placeholder. The backend does
not return a currency code; prices retain the existing locale-formatted
numeric presentation without assuming a currency or converting values.
The storefront does not process payment, collect shipping details, add taxes or
shipping charges, or simulate inventory. Prices retain the backend's numeric
format because the API does not provide a currency code. The two original
design reference images were not available in the workspace, so the styling
follows the written visual direction.

Run the frontend checks from `frontend/`:

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

Equivalent commands on macOS are `npm run lint`, `npm test`, and
`npm run build`.

The user selector stores only a numeric user ID in localStorage and confirms
that it still exists through `GET /users/{id}` when restoring it. This is a
coursework demonstration convenience, **not authentication**; the backend
does not implement identity verification or authorization.

## Demonstration administration area

The frontend also provides a management interface under `/admin`. It is a
demonstration UI for the existing backend, not a protected administrator
account. The backend has no authentication or authorization, so do not expose
this application or its write endpoints to an untrusted network.

### Routes and available operations

- `/admin` — current product, in-stock, out-of-stock, category, and customer
  totals fetched from the existing APIs. Order counts and revenue are not
  shown because the backend has no global order-list endpoint.
- `/admin/products` — search and filter the actual product catalogue, sort by
  ID/name/price, paginate, edit, and delete products. `/admin/products/new`
  creates a product and `/admin/products/:id/edit` edits one.
- `/admin/categories` — search, sort, paginate, edit, and delete category
  records. `/admin/categories/new` creates one and
  `/admin/categories/:id/edit` edits one.
- `/admin/customers` — locally search the actual user collection returned by
  `GET /users`; `/admin/customers/:id` shows a customer and their orders.
- `/admin/orders` — select a customer to retrieve their actual orders;
  `/admin/orders/:id` shows an order and offers only backend-permitted status
  changes.

The interface calls the same existing Spring endpoints used by the
storefront; it does not add API routes or database tables. Product forms use
the current API constraints: required name and description, a description
of at least 15 characters, non-negative price and stock, and zero stock is
valid. Product update requests replace the full product payload. Since the
product DTO does not include category IDs, the edit page discovers category
links through category-filtered product pages and rechecks them before saving
to avoid unintentionally clearing links. The backend has no record version,
so simultaneous edits cannot be made atomic. Category deletion is confirmed
and may be rejected by the backend when relationships prevent it; the UI
does not unlink products automatically.

Orders must be queried for a selected customer using
`GET /api/orders?userId=<id>`; the UI does not claim that this is a global
order list. Permitted transitions are `PENDING` to `CONFIRMED` or
`CANCELLED`, `CONFIRMED` to `SHIPPED` or `CANCELLED`, and `SHIPPED` to
`DELIVERED`. `DELIVERED` and `CANCELLED` are terminal. Cancellation asks for
confirmation and delegates stock restoration to the backend. Customer
inspection and order selection are independent of the storefront's selected
demo user and do not change that user's cart.

The administration shell is responsive and links to the existing Swagger UI
at <http://localhost:8080/swagger-ui/index.html>. It uses flat tables and
forms consistent with the storefront design. The interface does not provide
authentication, authorization, role management, global order analytics,
payments, bulk imports, or destructive relationship cleanup.

Run the frontend checks from `frontend/` after changing administration code:

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

Equivalent macOS commands are `npm run lint`, `npm test`, and `npm run build`.
The administration workflow tests cover real route rendering with mocked API
boundaries, form validation and payloads, preservation and conflict detection
for product category links, deletion confirmation, customer-scoped order
isolation, and valid order transitions.
