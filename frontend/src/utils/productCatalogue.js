export const DEFAULT_PRODUCT_PAGE_SIZE = 12;

export const MAX_BACKEND_INTEGER = 2_147_483_647;
const SORT_FIELDS = ['id', 'name', 'price'];
const DIRECTIONS = ['asc', 'desc'];

function parseNonNegativeInteger(value, fallback) {
  if (!/^\d+$/.test(value || '')) {
    return fallback;
  }

  const parsed = Number(value);
  return Number.isSafeInteger(parsed) &&
    parsed >= 0 &&
    parsed <= MAX_BACKEND_INTEGER
    ? parsed
    : fallback;
}

function parsePositiveInteger(value) {
  if (!/^[1-9]\d*$/.test(value || '')) {
    return null;
  }

  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed <= MAX_BACKEND_INTEGER
    ? parsed
    : null;
}

function parsePrice(value) {
  if (value === null || value.trim() === '') {
    return { value: null, error: '' };
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return { value: null, error: 'Prices must be valid non-negative numbers.' };
  }

  return { value: parsed, error: '' };
}

export function validatePriceRange(minimum, maximum) {
  const min = parsePrice(minimum);
  const max = parsePrice(maximum);
  const error =
    min.error ||
    max.error ||
    (min.value !== null && max.value !== null && min.value > max.value
      ? 'Minimum price cannot be greater than maximum price.'
      : '');

  return {
    error,
    minPrice: min.value,
    maxPrice: max.value,
  };
}

export function readCatalogueState(searchParams) {
  const name = (searchParams.get('name') || '').trim();
  const rawMinPrice = searchParams.get('minPrice');
  const rawMaxPrice = searchParams.get('maxPrice');
  const priceRange = validatePriceRange(rawMinPrice, rawMaxPrice);
  const rawSortBy = searchParams.get('sortBy');
  const rawDirection = searchParams.get('direction');
  const sortBy = SORT_FIELDS.includes(rawSortBy) ? rawSortBy : 'id';
  const direction =
    rawSortBy && SORT_FIELDS.includes(rawSortBy) && DIRECTIONS.includes(rawDirection)
      ? rawDirection
      : 'asc';
  const rawAvailability = searchParams.get('inStock');

  return {
    name,
    categoryId: parsePositiveInteger(searchParams.get('categoryId')),
    minPrice: priceRange.minPrice,
    maxPrice: priceRange.maxPrice,
    priceError: priceRange.error,
    inStock:
      rawAvailability === 'true'
        ? true
        : rawAvailability === 'false'
          ? false
          : null,
    page: parseNonNegativeInteger(searchParams.get('page'), 0),
    size: (() => {
      const size = parsePositiveInteger(searchParams.get('size'));
      return size !== null && size <= 100 ? size : DEFAULT_PRODUCT_PAGE_SIZE;
    })(),
    sortBy,
    direction,
  };
}

export function buildProductQuery(state) {
  return {
    ...(state.name ? { name: state.name } : {}),
    ...(state.categoryId !== null ? { categoryId: state.categoryId } : {}),
    ...(state.minPrice !== null ? { minPrice: state.minPrice } : {}),
    ...(state.maxPrice !== null ? { maxPrice: state.maxPrice } : {}),
    ...(state.inStock !== null ? { inStock: state.inStock } : {}),
    page: state.page,
    size: state.size,
    sortBy: state.sortBy,
    direction: state.direction,
  };
}
