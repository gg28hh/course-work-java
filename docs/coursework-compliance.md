# Coursework compliance notes

This document records what is present in the repository, not a substitute
for the official assignment rubric. No authoritative coursework specification
was found in the repository during the final-review audit.

## Implemented scope observed in source

- Spring Boot REST modules for Product, Category, User, Cart, and Order.
- Spring Data JPA persistence with a MySQL connector and Jakarta Validation.
- User relationships for carts and orders, DTO-based responses, and a shared
  error envelope.
- Product and category search/filter/pagination, cart management, transactional
  checkout, stock checks, order status transitions, and cancellation stock
  restoration.
- OpenAPI documentation and Swagger UI.
- A separate React/Vite JavaScript storefront and demonstration admin UI with
  tests.

These are repository-level features; this document does not assign individual
student contributions or claim that an instructor has accepted them.

## Items requiring confirmation against the rubric

1. **Database engine:** the checked-in application and test properties use
   MySQL (`cw` and `cw_test`). Earlier project briefing text mentioned
   PostgreSQL in an introductory context, but the original grading
   specification is not available here. Confirm that MySQL is acceptable
   before submission; do not silently substitute databases late in the project.
2. **Runtime verification:** current final-review build/test execution was
   blocked by sandbox/tool access. See [testing status](testing.md). Do not
   present historical test counts as fresh results.
3. **Security scope:** user selection in the frontend is not authentication.
   The API and `/admin` routes are unprotected. Keep demonstrations local and
   disclose this limitation.
4. **Commerce scope:** no payment, shipping, tax, or currency-code integration
   is implemented. Prices are numeric values from the API.
5. **Persistence migration:** Hibernate `update` is configured, but there is
   no reviewed migration history or live-schema verification.

Before submission, compare these points to the official rubric and record any
instructor-approved deviations in the team's submission notes.
