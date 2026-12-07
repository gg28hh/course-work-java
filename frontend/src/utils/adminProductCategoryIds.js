import { getProducts } from '../api/productApi';

const PAGE_SIZE = 100;

function validPage(result) {
  return (
    Array.isArray(result?.products) &&
    Number.isSafeInteger(Number(result?.totalProducts)) &&
    Number(result.totalProducts) >= 0
  );
}

async function categoryContainsProduct(categoryId, productId, signal) {
  const firstPage = await getProducts(
    {
      categoryId,
      page: 0,
      size: PAGE_SIZE,
      sortBy: 'id',
      direction: 'asc',
    },
    { signal },
  );
  if (!validPage(firstPage)) {
    throw new Error('The category-filtered product response was invalid.');
  }

  const totalProducts = Number(firstPage.totalProducts);
  if (totalProducts === 0) {
    return false;
  }

  let low = 0;
  let high = Math.ceil(totalProducts / PAGE_SIZE) - 1;
  let result = firstPage;

  while (low <= high) {
    const page = Math.floor((low + high) / 2);
    if (page !== 0) {
      result = await getProducts(
        {
          categoryId,
          page,
          size: PAGE_SIZE,
          sortBy: 'id',
          direction: 'asc',
        },
        { signal },
      );
      if (!validPage(result) || Number(result.totalProducts) !== totalProducts) {
        throw new Error('Product category results changed while being checked. Reload the product.');
      }
    }

    if (result.products.some((product) => Number(product.id) === productId)) {
      return true;
    }

    const firstId = Number(result.products[0]?.id);
    const lastId = Number(result.products[result.products.length - 1]?.id);
    if (
      result.products.length === 0 ||
      !Number.isSafeInteger(firstId) ||
      !Number.isSafeInteger(lastId)
    ) {
      throw new Error('Product category results changed while being checked. Reload the product.');
    }

    if (productId < firstId) {
      high = page - 1;
    } else if (productId > lastId) {
      low = page + 1;
    } else {
      return false;
    }
  }

  return false;
}

export async function discoverProductCategoryIds(productId, categories, signal) {
  const categoryIds = [];
  for (const category of categories) {
    const categoryId = Number(category?.id);
    if (!Number.isSafeInteger(categoryId) || categoryId <= 0) {
      throw new Error('A category response contained an invalid ID.');
    }
    if (await categoryContainsProduct(categoryId, productId, signal)) {
      categoryIds.push(categoryId);
    }
  }
  return categoryIds.sort((first, second) => first - second);
}
