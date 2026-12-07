import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/common/EmptyState';
import ErrorState from '../components/common/ErrorState';
import LoadingState from '../components/common/LoadingState';
import ProductGrid from '../components/product/ProductGrid';
import useCategories from '../hooks/useCategories';
import useProductCatalogue from '../hooks/useProductCatalogue';
import {
  DEFAULT_PRODUCT_PAGE_SIZE,
  validatePriceRange,
} from '../utils/productCatalogue';

const SORT_OPTIONS = [
  { value: 'id:asc', label: 'Default order' },
  { value: 'id:desc', label: 'ID: high to low' },
  { value: 'name:asc', label: 'Name A–Z' },
  { value: 'name:desc', label: 'Name Z–A' },
  { value: 'price:asc', label: 'Price: low to high' },
  { value: 'price:desc', label: 'Price: high to low' },
];

const PAGE_SIZES = [12, 24, 48, 100];

function getVisiblePages(totalPages, currentPage) {
  const pages = new Set([0, totalPages - 1]);
  for (
    let page = Math.max(0, currentPage - 2);
    page <= Math.min(totalPages - 1, currentPage + 2);
    page += 1
  ) {
    pages.add(page);
  }
  return [...pages].sort((first, second) => first - second);
}

export default function ProductsPage() {
  const {
    products,
    totalProducts,
    totalPages,
    loading,
    error,
    retry,
    state,
    updateParams,
  } = useProductCatalogue();
  const {
    categories,
    loading: categoriesLoading,
    error: categoriesError,
    retry: retryCategories,
  } = useCategories();
  const [searchText, setSearchText] = useState(state.name);
  const [minimumPrice, setMinimumPrice] = useState(
    state.minPrice === null ? '' : String(state.minPrice),
  );
  const [maximumPrice, setMaximumPrice] = useState(
    state.maxPrice === null ? '' : String(state.maxPrice),
  );
  const [priceError, setPriceError] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    setSearchText(state.name);
  }, [state.name]);

  useEffect(() => {
    const normalized = searchText.trim();
    if (normalized === state.name) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      updateParams({ name: normalized, page: 0 }, { replace: true });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchText, state.name, updateParams]);

  useEffect(() => {
    setMinimumPrice(state.minPrice === null ? '' : String(state.minPrice));
    setMaximumPrice(state.maxPrice === null ? '' : String(state.maxPrice));
  }, [state.minPrice, state.maxPrice]);

  function applyPriceRange(event) {
    event.preventDefault();
    const result = validatePriceRange(minimumPrice, maximumPrice);
    setPriceError(result.error);
    if (result.error) {
      return;
    }

    updateParams({
      minPrice: result.minPrice,
      maxPrice: result.maxPrice,
      page: 0,
    });
  }

  function changeSort(event) {
    const [sortBy, direction] = event.target.value.split(':');
    updateParams({ sortBy, direction, page: 0 });
  }

  function changeAvailability(event) {
    const value =
      event.target.value === 'inStock'
        ? true
        : event.target.value === 'outOfStock'
          ? false
          : null;
    updateParams({ inStock: value, page: 0 });
  }

  function changePageSize(event) {
    updateParams({ size: Number(event.target.value), page: 0 });
  }

  const availability =
    state.inStock === true
      ? 'inStock'
      : state.inStock === false
        ? 'outOfStock'
        : 'all';
  const priceValidation = priceError || state.priceError;
  const visiblePages = getVisiblePages(totalPages, state.page);

  return (
    <>
      <header className="catalogue-hero">
        <div className="page-gutter catalogue-hero__inner">
          <p className="eyebrow">The Common Goods collection</p>
          <h1>Find your<br />next good thing.</h1>
          <p>
            Browse what is available now. Search by name, narrow the collection,
            and sort the results to find a useful fit.
          </p>
        </div>
      </header>

      <main className="catalogue page-gutter">
        <div className="catalogue-toolbar">
          <label className="catalogue-search">
            <span>Search products</span>
            <input
              autoComplete="off"
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Try a product name"
              type="search"
              value={searchText}
            />
          </label>
          <label className="catalogue-sort">
            <span>Sort by</span>
            <select
              onChange={changeSort}
              value={`${state.sortBy}:${state.direction}`}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <p aria-live="polite" className="catalogue-count">
            {loading
              ? 'Loading products'
              : `${totalProducts} ${totalProducts === 1 ? 'product' : 'products'}`}
          </p>
          <button
            aria-expanded={filtersOpen}
            className="catalogue-filter-toggle"
            onClick={() => setFiltersOpen((open) => !open)}
            type="button"
          >
            {filtersOpen ? 'Hide filters' : 'Filters'}
          </button>
        </div>

        <div className="catalogue-layout">
          <aside
            aria-label="Product filters"
            className={`catalogue-filters${filtersOpen ? ' catalogue-filters--open' : ''}`}
          >
            <div className="catalogue-filter-group">
              <h2>Category</h2>
              {categoriesLoading ? (
                <p className="filter-note" role="status">Loading categories…</p>
              ) : null}
              {!categoriesLoading && categoriesError ? (
                <div className="filter-error" role="alert">
                  <p>{categoriesError.message}</p>
                  <button onClick={retryCategories} type="button">Try again</button>
                </div>
              ) : null}
              {!categoriesLoading && !categoriesError ? (
                <label className="filter-control">
                  <span className="visually-hidden">Filter by category</span>
                  <select
                    onChange={(event) =>
                      updateParams({
                        categoryId: event.target.value || null,
                        page: 0,
                      })
                    }
                    value={state.categoryId === null ? '' : String(state.categoryId)}
                  >
                    <option value="">All categories</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
            </div>

            <form className="catalogue-filter-group" noValidate onSubmit={applyPriceRange}>
              <h2>Price range</h2>
              <label className="filter-control">
                <span>Minimum</span>
                <input
                  aria-invalid={Boolean(priceValidation)}
                  inputMode="decimal"
                  min="0"
                  onChange={(event) => {
                    setMinimumPrice(event.target.value);
                    setPriceError('');
                  }}
                  placeholder="No minimum"
                  step="any"
                  type="number"
                  value={minimumPrice}
                />
              </label>
              <label className="filter-control">
                <span>Maximum</span>
                <input
                  aria-invalid={Boolean(priceValidation)}
                  inputMode="decimal"
                  min="0"
                  onChange={(event) => {
                    setMaximumPrice(event.target.value);
                    setPriceError('');
                  }}
                  placeholder="No maximum"
                  step="any"
                  type="number"
                  value={maximumPrice}
                />
              </label>
              {priceValidation ? (
                <p className="filter-validation" role="alert">{priceValidation}</p>
              ) : null}
              <div className="catalogue-filter-actions">
                <button className="filter-apply" type="submit">Apply price</button>
                <button
                  className="filter-clear"
                  onClick={() => {
                    setMinimumPrice('');
                    setMaximumPrice('');
                    setPriceError('');
                    updateParams({ minPrice: null, maxPrice: null, page: 0 });
                  }}
                  type="button"
                >
                  Clear
                </button>
              </div>
            </form>

            <div className="catalogue-filter-group">
              <h2>Availability</h2>
              <label className="filter-control">
                <span className="visually-hidden">Filter by availability</span>
                <select onChange={changeAvailability} value={availability}>
                  <option value="all">All products</option>
                  <option value="inStock">In stock</option>
                  <option value="outOfStock">Out of stock</option>
                </select>
              </label>
            </div>
          </aside>

          <section aria-label="Product results" className="catalogue-results">
            {state.priceError ? (
              <p className="catalogue-url-error" role="alert">
                Correct the price range to load products.
              </p>
            ) : null}
            {loading ? <LoadingState label="Loading the collection…" /> : null}
            {!loading && error ? <ErrorState error={error} onRetry={retry} /> : null}
            {!loading && !error && !priceValidation && products.length === 0 ? (
              <EmptyState title="Nothing matched this search">
                Try another name or clear one of the selected filters.
              </EmptyState>
            ) : null}
            {!loading && !error && !priceValidation && products.length > 0 ? (
              <ProductGrid products={products} />
            ) : null}

            {!loading && !error && !priceValidation && totalPages > 1 ? (
              <nav aria-label="Product catalogue pages" className="catalogue-pagination">
                <button
                  disabled={state.page === 0}
                  onClick={() => updateParams({ page: state.page - 1 })}
                  type="button"
                >
                  Previous
                </button>
                {visiblePages.map((page, index) => {
                  const previous = visiblePages[index - 1];
                  return (
                    <span className="catalogue-pagination__item" key={page}>
                      {previous !== undefined && page - previous > 1 ? (
                        <span aria-hidden="true">…</span>
                      ) : null}
                      <button
                        aria-current={page === state.page ? 'page' : undefined}
                        aria-label={`Page ${page + 1}`}
                        onClick={() => updateParams({ page })}
                        type="button"
                      >
                        {page + 1}
                      </button>
                    </span>
                  );
                })}
                <button
                  disabled={state.page >= totalPages - 1}
                  onClick={() => updateParams({ page: state.page + 1 })}
                  type="button"
                >
                  Next
                </button>
                <label className="catalogue-page-size">
                  <span>Per page</span>
                  <select onChange={changePageSize} value={state.size}>
                    {PAGE_SIZES.map((size) => (
                      <option key={size} value={size}>{size}</option>
                    ))}
                    {state.size !== DEFAULT_PRODUCT_PAGE_SIZE &&
                    !PAGE_SIZES.includes(state.size) ? (
                      <option value={state.size}>{state.size}</option>
                    ) : null}
                  </select>
                </label>
              </nav>
            ) : null}
            <Link className="catalogue-back-link" to="/">Back to home</Link>
          </section>
        </div>
      </main>
    </>
  );
}
