const API_ORIGIN = 'http://127.0.0.1:8080';
const CATEGORY_NAME = 'Coursework Demo';
const PRODUCTS = [
  {
    name: 'Demo Desk Lamp',
    description: 'A simple adjustable lamp for a home workspace.',
    price: 34.5,
    stockQuantity: 8,
  },
  {
    name: 'Demo Canvas Tote',
    description: 'A reusable everyday tote made from sturdy canvas.',
    price: 18,
    stockQuantity: 12,
  },
  {
    name: 'Demo Ceramic Mug',
    description: 'A durable ceramic mug for daily use.',
    price: 12.5,
    stockQuantity: 10,
  },
];

async function request(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(new URL(path, API_ORIGIN), {
      method,
      headers: {
        Accept: 'application/json',
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch (error) {
    throw new Error(
      `Could not reach the local backend at ${API_ORIGIN}. Start Spring Boot first.`,
      { cause: error },
    );
  }

  const text = await response.text();
  let data = null;
  if (text.trim()) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(`Backend returned malformed JSON (${response.status}).`);
    }
  }

  if (!response.ok) {
    const reason =
      typeof data?.message === 'string' ? `: ${data.message}` : '';
    throw new Error(`${method} ${path} failed with HTTP ${response.status}${reason}`);
  }

  return data;
}

async function findCategory(name) {
  const query = new URLSearchParams({
    name,
    page: '0',
    size: '100',
    sortBy: 'name',
    direction: 'asc',
  });
  const page = await request(`/categories?${query}`);
  if (!Array.isArray(page?.categories)) {
    throw new Error('GET /categories returned an unexpected response shape.');
  }
  return page.categories.find((category) => category.name === name);
}

async function findProduct(name) {
  const query = new URLSearchParams({
    name,
    page: '0',
    size: '100',
    sortBy: 'name',
    direction: 'asc',
  });
  const page = await request(`/products?${query}`);
  if (!Array.isArray(page?.products)) {
    throw new Error('GET /products returned an unexpected response shape.');
  }
  return page.products.find((product) => product.name === name);
}

async function seedDemoCatalog() {
  if (!process.argv.includes('--confirm')) {
    console.error(
      'This writes demo categories and products to the local development API. ' +
        'Use only with a disposable/local cw database, then rerun with --confirm.',
    );
    process.exitCode = 1;
    return;
  }

  let category = await findCategory(CATEGORY_NAME);
  if (category) {
    console.log(`Keeping existing category "${category.name}" (id ${category.id}).`);
  } else {
    category = await request('/category', {
      method: 'POST',
      body: {
        name: CATEGORY_NAME,
        description: 'Sample category for local coursework demonstrations.',
      },
    });
    console.log(`Created category "${category.name}" (id ${category.id}).`);
  }

  for (const product of PRODUCTS) {
    const existing = await findProduct(product.name);
    if (existing) {
      console.log(`Keeping existing product "${existing.name}" (id ${existing.id}).`);
      continue;
    }

    const created = await request('/product', {
      method: 'POST',
      body: { ...product, categories: [{ id: category.id }] },
    });
    console.log(`Created product "${created.name}" (id ${created.id}).`);
  }

  console.log(
    'Catalog seed complete. No users, carts, orders, or existing records were changed.',
  );
}

seedDemoCatalog().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
