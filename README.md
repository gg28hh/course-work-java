# Common Goods E-commerce Store

A university coursework project containing a Spring Boot REST API and a
separate React storefront for products, categories, user profiles, carts, and
orders. The frontend also includes an unprotected demonstration admin area.

## Quick start

The backend requires JDK 17 or newer, MySQL, and the Maven Wrapper. Create the
`cw` database, configure `DB_USERNAME` and `DB_PASSWORD`, then start it from
the repository root:

```powershell
.\mvnw.cmd spring-boot:run
```

In another terminal, start the frontend:

```powershell
Set-Location .\frontend
npm ci
npm run dev
```

The API is served at <http://localhost:8080>; the Vite app is served at
<http://localhost:5173>. Configure database and test credentials only in the
local shell. The admin pages and write APIs do not implement authentication;
keep the application on a trusted local network.

## Project documentation

- [Local setup and feature guide](README2.md)
- [Architecture overview](docs/architecture.md)
- [Database ER diagram](docs/database-erd.md)
- [API reference](docs/api-reference.md)
- [Testing and verification status](docs/testing.md)
- [Coursework compliance notes](docs/coursework-compliance.md)
- [Safe local demonstration guide](docs/demo-guide.md)

Swagger UI is available at <http://localhost:8080/swagger-ui/index.html> when
the backend is running.
