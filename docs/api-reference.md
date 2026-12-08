# REST API reference

Base URL for local development: `http://localhost:8080`. Swagger UI and
generated API definitions are available at `/swagger-ui/index.html`,
`/v3/api-docs`, and `/v3/api-docs.yaml`.

## Products

| Method and path | Purpose | Success |
|---|---|---|
| `POST /product` | Create product; request contains name, description (at least 15 characters), non-negative `price`, non-negative `stockQuantity`, and optional existing category references (`categories: [{"id": 1}]`). | `201` |
| `PUT /product/{id}` | Replace editable product fields/category references. | `200` |
| `GET /products` | Search and page products. Query parameters: `name`, `categoryId`, `minPrice`, `maxPrice`, `inStock`, `page`, `size`, `sortBy`, `direction`. | `200` |
| `GET /product/{id}` | Get one product. | `200` |
| `DELETE /product/{id}` | Delete one product. | `204` |

Product pages contain `products` and `totalProducts`. Paging is zero-based;
page size is 1–100. Sort fields are `id`, `name`, or `price`; direction is
`asc` or `desc`. IDs must be positive. Product responses are `ProductDTO`s
and do not include categories.

## Categories

| Method and path | Purpose | Success |
|---|---|---|
| `POST /category` | Create a category with required name and optional description. | `201` |
| `PUT /category/{id}` | Update name and description. | `200` |
| `GET /categories` | Search/page by optional `name`, `page`, `size`, `sortBy`, and `direction`. | `200` |
| `GET /category/{id}` | Get one category. | `200` |
| `DELETE /category/{id}` | Delete a category. | `204` |

Category names are unique. Paging defaults to page `0`, size `10`; page size
is 1–100. Sort fields are `id` or `name`. Category pages include `categories`,
`totalCategories`, `currentPage`, `totalPages`, and `pageSize`.

## Users

| Method and path | Purpose | Success |
|---|---|---|
| `POST /users` | Create user: required `firstName`, `lastName`, `email`. | `201` |
| `GET /users` | List users. | `200` |
| `GET /users/{id}` | Get user by positive numeric ID. | `200` |
| `PUT /users/{id}` | Replace first name, last name, and email. | `200` |

Email is trimmed and normalized to lowercase; it must be valid and unique.
User responses include `id`, names, email, and `createdAt`.

## Cart

| Method and path | Purpose | Success |
|---|---|---|
| `GET /api/cart/{userId}` | Get the user's cart. | `200` |
| `POST /api/cart/items` | Add quantity to a cart. Body: `{"userId":1,"productId":1,"quantity":2}`. | `200` |
| `PUT /api/cart/items` | Set a cart-line quantity using the same body shape. | `200` |
| `DELETE /api/cart/items?userId=1&productId=1` | Remove a product line. Both query parameters are required. | `200` |
| `DELETE /api/cart/{userId}/items` | Clear the cart. | `200` |

IDs and quantity must be positive. Requested quantities cannot exceed available
stock. A successful response contains cart and line-item DTOs with totals.

## Orders

| Method and path | Purpose | Success |
|---|---|---|
| `POST /api/orders/checkout` | Checkout a user cart. Body: `{"userId":1}`. | `201` |
| `GET /api/orders?userId=1` | List a user's orders; `userId` is required. | `200` |
| `GET /api/orders/{orderId}` | Get an order and its item snapshots. | `200` |
| `PATCH /api/orders/{orderId}/status` | Update status. Body: `{"status":"CONFIRMED"}`. | `200` |

Status values are `PENDING`, `CONFIRMED`, `SHIPPED`, `DELIVERED`, and
`CANCELLED`. Checkout rejects empty carts or insufficient stock. Cancellation
restores inventory. See the [architecture overview](architecture.md) for
allowed transitions.

## Errors

Validation and known request failures normally return a JSON envelope:

```json
{
  "timestamp": "2026-12-07T19:30:00Z",
  "status": 400,
  "error": "Bad Request",
  "message": "Request validation failed.",
  "path": "/users",
  "fieldErrors": {
    "email": ["Email must be valid!"]
  }
}
```

`fieldErrors` maps fields to arrays of validation messages. Common statuses are
400 (validation/invalid input), 404 (missing resource), 409 (duplicate or
recognized data-integrity conflict), 405 (unsupported method, with `Allow`),
415 (unsupported media type, with supported types in `Accept`), and 500
(sanitized unexpected failure). Some legacy service paths intentionally
return a bodyless 404; clients should not assume every error has a JSON body.
The stable `message` property remains available; internal stack traces, SQL,
and infrastructure details are not public API data.
