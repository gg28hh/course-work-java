# Safe local demonstration guide

Use a private local development database. The admin UI and API have no
authentication, and checkout changes stock, carts, and order records.
Never expose the demo backend to an untrusted network or use a shared,
production, or test database for this walkthrough.

## 1. Start the local stack

1. Create/use the `cw` MySQL database and set `DB_USERNAME` and `DB_PASSWORD`
   in the backend shell. Do not copy credentials into this guide or frontend.
2. From the repository root, start Spring Boot:

   ```powershell
   .\mvnw.cmd spring-boot:run
   ```

3. In a separate shell, prepare and start the frontend:

   ```powershell
   Set-Location .\frontend
   npm ci
   npm run dev
   ```

4. Open <http://localhost:5173>. The API and Swagger UI are at
   <http://localhost:8080> and
   <http://localhost:8080/swagger-ui/index.html>.

## 2. Add optional sample catalogue data

The explicit seed command creates one `Coursework Demo` category and three
sample products if they are not already present. It only talks to the fixed
loopback API address `http://127.0.0.1:8080`; it has no remote URL override. It
does not create users, add cart lines, submit orders, delete records, or modify
existing matching records.

Confirm that the local backend is connected to the disposable/development
database `cw`, then run:

```powershell
npm run seed:demo -- --confirm
```

The `--confirm` flag is required before the script makes any HTTP request.
The operation is additive and idempotent for exact sample names. It is not
appropriate for `cw_test`; running it there changes data used by integration
tests.

## 3. Demonstrate storefront flows

1. Use **Profile** to create or select a real local User. Record its numeric
   ID; the selector is not a login system.
2. Browse **Products** and **Categories**, open a product, and add an
   in-stock quantity to the cart.
3. Review the cart and change/remove a line if desired.
4. Before checkout, confirm the database is disposable. Checkout creates an
   Order, decrements stock, and empties that cart.
5. Open **Orders** to inspect the new order. Cancellation is only offered for
   valid early lifecycle states and the backend restores stock.
6. Visit `/admin` to demonstrate product/category management and customer-
   scoped order inspection. The UI is not access-controlled.

For read-only exploration, skip checkout and all admin create/update/delete
actions. The demo seed script is a catalogue setup aid, not a database reset
tool; it never cleans up records.
