# Architecture overview

## Runtime components

```text
Browser
  React 19 + Vite frontend (frontend/)
        | native Fetch through /backend proxy
        v
  Spring Boot 4.1.2 REST API (Java 17 target)
        | Spring MVC / Jakarta Validation
        v
  Service -> Spring Data JPA repositories -> Hibernate -> MySQL
```

The frontend is a separate JavaScript/JSX application. In development, Vite
forwards `/backend/...` to `http://localhost:8080/...`; the proxy is not part
of a production build. Set a production API base URL or provide a reverse
proxy when deploying.

## Backend structure

Java sources live under `src/main/java/com/example/cw` and are organized by
domain: `product`, `category`, `user`, `cart`, `order`, `exceptions`, and
configuration. The modules follow controller, service, repository, model/DTO,
and mapper responsibilities:

- Controllers expose the existing REST contracts and validate request input.
- Services contain domain operations and transactional checkout/status logic.
- Spring Data repositories own persistence queries and locking.
- DTOs and mappers shape responses without returning Cart or Order entities.
- `GlobalExceptionHandler` maps known failures to the shared error envelope.
- Springdoc publishes the generated OpenAPI specification and Swagger UI.

Product and Category creation controllers currently accept their JPA request
models; User, Cart, and Order requests use dedicated records/DTOs.

## Frontend structure

`frontend/src` contains endpoint clients in `api/`, page-level routes in
`pages/`, reusable UI in `components/`, shared user/cart providers in
`context/`, data hooks in `hooks/`, styling in `styles/`, and Vitest tests in
`test/`. The project uses React Router, native Fetch, CSS, ESLint, Vitest, and
React Testing Library; it does not use a UI component framework.

The selected user ID is a coursework convenience persisted in localStorage,
not authentication. Cart and order state are sourced from the backend.
Administration routes reuse the same API and are not protected by a role or
login.

## Checkout and order lifecycle

Checkout is a transactional service operation. It validates the user and
non-empty cart, sorts cart lines by product ID, obtains each product using a
`PESSIMISTIC_WRITE` lock, checks stock and price, decrements inventory, saves
the order and item snapshots, and clears the cart. If any line fails, the
transaction rolls back stock, order, and cart changes.

Order transitions are `PENDING -> CONFIRMED|CANCELLED`,
`CONFIRMED -> SHIPPED|CANCELLED`, and `SHIPPED -> DELIVERED`. Delivered and
cancelled orders are terminal. Cancellation restores stock transactionally;
repeating the current status is idempotent.

## Operational boundaries

- MySQL is the configured database. Hibernate uses `ddl-auto=update`; no
  versioned migration tool is configured.
- The backend implements no authentication, authorization, payment processing,
  shipping calculation, or currency metadata.
- See the [database mappings](database-erd.md), [API reference](api-reference.md),
  and [coursework compliance notes](coursework-compliance.md) before deployment
  or assessment.
