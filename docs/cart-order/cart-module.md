# Shopping Cart module

[Cart & Order overview](README.md) · [Architecture](architecture.md)

## 1. Responsibility

The Cart module stores a customer's product selections and quantities before purchase. It checks quantities against stock and calculates the current value of the selection. Adding products does not reduce inventory: the actual inventory deduction occurs during checkout, inside the Order module.

Source: [cart package](../../src/main/java/com/example/cw/cart).

## 2. REST contract

Base URL for local development: `http://localhost:8080`. The current API is also available in Swagger UI at `/swagger-ui/index.html`.

| HTTP method and path | Request | Service | Success |
|---|---|---|---|
| `GET /api/cart/{userId}` | Positive user ID | `GetCartService` | 200 |
| `POST /api/cart/items` | `userId`, `productId`, `quantity` | `AddCartItemService` | 200 |
| `PUT /api/cart/items` | `userId`, `productId`, `quantity` | `UpdateCartItemService` | 200 |
| `DELETE /api/cart/items?userId=1&productId=1` | Both query parameters | `RemoveCartItemService` | 200 |
| `DELETE /api/cart/{userId}/items` | Positive user ID | `ClearCartService` | 200 |

Successful operations return a `CartDTO` with the current cart lines and total. IDs in these examples are illustrative; use existing records from a disposable local database.

### Example add / update request

```json
{
  "userId": 1,
  "productId": 7,
  "quantity": 2
}
```

For POST, `quantity` is the number of additional units. For PUT, it is the new absolute quantity of an existing line.

### Illustrative response

```json
{
  "id": 4,
  "userId": 1,
  "items": [
    {
      "id": 12,
      "productId": 7,
      "productName": "Desk lamp",
      "unitPrice": 15.00,
      "quantity": 2,
      "subtotal": 30.00,
      "imageUrl": null
    }
  ],
  "totalPrice": 30.00
}
```

This is a schematic example of the integrated DTO fields, not a captured live response. `imageUrl` was added later by the catalog integration.

## 3. Service behavior

### Get cart — `GetCartService`

1. Check that the supplied user ID is positive.
2. In the integrated version, require an existing User.
3. Look up the cart for that user.
4. Return 404 if a cart is not found; otherwise map it to `CartDTO`.

The read operation uses `@Transactional(readOnly = true)`, allowing consistent traversal of mapped relationships during DTO conversion. A missing cart is distinct from an existing cart with zero items.

### Add an item — `AddCartItemService`

1. Require a non-null command and positive user ID, product ID and quantity.
2. Look up the existing user and product.
3. Locate the user's cart or create one if this is the first addition.
4. Search for an existing line for the same cart/product pair.
5. Calculate the resulting quantity: old quantity plus new quantity (or simply the requested quantity for a new line).
6. Reject the operation if current stock is missing or insufficient for the resulting quantity.
7. Update the existing line or create a new `CartItem`.
8. Save and flush the item; return the updated cart DTO.

The intermediate quantity calculation uses a wider integer type before assigning the validated result to the item. The unique cart/product mapping prevents duplicate lines for the same product.

### Update an item — `UpdateCartItemService`

Require a positive replacement quantity and valid IDs. Look up the existing user, cart, product and item, validate the requested quantity against current stock, set the new quantity, save and return updated totals. Updating does not add to the existing quantity. A zero quantity is not a removal command; use DELETE to remove a line.

### Remove an item — `RemoveCartItemService`

Locate the existing user, cart, product and item. Remove the item from the cart's collection, save and flush the cart, and map the remaining selection. The orphan-removal mapping handles deletion of the cart item row. No inventory is restored because the cart never deducted stock.

### Clear cart — `ClearCartService`

Locate the existing cart for the user, clear its item collection, save and flush, and return a cart with no items and zero total. The Cart entity itself is kept.

The modifying services are transactional. In the original implementation, each operation delegated to the project's `Command` interface; the retrieval operation uses `Query`.

## 4. Calculation rules

[`CartMapper`](../../src/main/java/com/example/cw/cart/mapper/CartMapper.java) reads each product's current name and price, converts the price to `BigDecimal`, calculates the subtotal, and sums all subtotals:

```text
line subtotal = unit price × quantity
cart total    = sum of line subtotals
empty total   = 0
```

For example, 2 units at 15.00 plus 1 unit at 9.50 result in 39.50. Totals are generated on the server, not accepted from the request body.

Cart prices are based on current catalog prices; checkout separately validates and rounds unit prices for the recorded purchase.

## 5. Validation and failures

| Condition | Intended behavior |
|---|---|
| Null or non-positive ID/quantity | Reject as invalid input (400 in the integrated API). |
| Unknown user | User lookup fails (404 in the integrated API). |
| Unknown product | Product-not-found failure (404). |
| Missing cart or existing line for a lookup/update/remove operation | 404; some service paths return an empty response body. |
| Requested total exceeds stock | Reject as invalid business input (400). |
| Quantity zero in PUT | Reject; use DELETE instead. |

Later controller validation and the shared exception handler complement the original service-level checks. Clients should not assume that every error has a JSON body. The [shared API reference](../api-reference.md) describes the error envelope.

## 6. Implementation map

| File / group | Purpose |
|---|---|
| `CartController.java` | REST entry points. |
| `CartRepository.java` | Cart lookup; integrated lookup by `findByUser_Id`. |
| `CartItemRepository.java` | Locate a line by cart and product; item persistence. |
| `model/Cart.java`, `model/CartItem.java` | Persistent cart and product selections. |
| `model/AddCartItemCommand.java`, `UpdateCartItemCommand.java`, `RemoveCartItemCommand.java` | Inputs to business operations. |
| `model/CartDTO.java`, `CartItemDTO.java` | REST output model. |
| `mapper/CartMapper.java` | Entity-to-DTO mapping, totals. |
| `services/` | Five individual cart operations described above. |

The initial cart-stock checks are usability and validation measures, not a reservation mechanism. Two customers can both add the last available unit before anyone checks out. The final stock check and lock in [checkout](transactions-and-concurrency.md) determine which purchase can succeed.
