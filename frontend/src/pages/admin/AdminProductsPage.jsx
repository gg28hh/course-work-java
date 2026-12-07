import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { deleteProduct } from '../../api/productApi';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import LoadingState from '../../components/common/LoadingState';
import useCategories from '../../hooks/useCategories';
import useProductCatalogue from '../../hooks/useProductCatalogue';
import { formatPrice } from '../../utils/formatPrice';
import { validatePriceRange } from '../../utils/productCatalogue';

const SORT_OPTIONS = [
  { value: 'id:asc', label: 'ID: low to high' },
  { value: 'id:desc', label: 'ID: high to low' },
  { value: 'name:asc', label: 'Name A–Z' },
  { value: 'name:desc', label: 'Name Z–A' },
  { value: 'price:asc', label: 'Price: low to high' },
  { value: 'price:desc', label: 'Price: high to low' },
];

const PAGE_SIZES = [10, 25, 50, 100];

function visiblePages(totalPages, currentPage) {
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

export default function AdminProductsPage() {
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
  const location = useLocation();
  const [searchText, setSearchText] = useState(state.name);
  const [minimumPrice, setMinimumPrice] = useState(
    state.minPrice === null ? '' : String(state.minPrice),
  );
  const [maximumPrice, setMaximumPrice] = useState(
    state.maxPrice === null ? '' : String(state.maxPrice),
  );
  const [priceError, setPriceError] = useState('');
  const [rowError, setRowError] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const [notice, setNotice] = useState(location.state?.adminNotice || '');

  useEffect(() => setSearchText(state.name), [state.name]);
  useEffect(() => {
    setMinimumPrice(state.minPrice === null ? '' : String(state.minPrice));
    setMaximumPrice(state.maxPrice === null ? '' : String(state.maxPrice));
  }, [state.minPrice, state.maxPrice]);
  useEffect(() => {
    const normalized = searchText.trim();
    if (normalized === state.name) return undefined;
    const timer = window.setTimeout(
      () => updateParams({ name: normalized, page: 0 }, { replace: true }),
      300,
    );
    return () => window.clearTimeout(timer);
  }, [searchText, state.name, updateParams]);

  function applyPriceRange(event) {
    event.preventDefault();
    const result = validatePriceRange(minimumPrice, maximumPrice);
    setPriceError(result.error);
    if (!result.error) {
      updateParams({ minPrice: result.minPrice, maxPrice: result.maxPrice, page: 0 });
    }
  }

  async function removeProduct(product) {
    const confirmed = window.confirm(
      `Delete "${product.name}" (product #${product.id})? Existing cart or order relationships may prevent deletion.`,
    );
    if (!confirmed) return;

    setDeletingId(product.id);
    setRowError('');
    setNotice('');
    try {
      await deleteProduct(product.id);
      setNotice(`Product "${product.name}" was deleted.`);
      if (products.length === 1 && state.page > 0) {
        updateParams({ page: state.page - 1 });
      } else {
        retry();
      }
    } catch (requestError) {
      if (requestError?.kind !== 'aborted') {
        setRowError(requestError.message || 'The product could not be deleted.');
      }
    } finally {
      setDeletingId(null);
    }
  }

  const availability =
    state.inStock === true ? 'inStock' : state.inStock === false ? 'outOfStock' : 'all';
  const priceValidation = priceError || state.priceError;
  const pages = visiblePages(totalPages, state.page);

  return (
    <section className="admin-page">
      <header className="admin-page__heading">
        <div>
          <p className="eyebrow">Catalogue · Inventory</p>
          <h1>PRODUCTS</h1>
          <p>Search, filter, edit and manage the stock recorded by the backend.</p>
        </div>
        <Link className="button" to="/admin/products/new">Add product</Link>
      </header>

      {notice ? <p className="admin-feedback admin-feedback--success" role="status">{notice}</p> : null}
      {rowError ? <p className="admin-feedback admin-feedback--error" role="alert">{rowError}</p> : null}

      <div className="admin-toolbar">
        <label>
          <span>Search products</span>
          <input
            autoComplete="off"
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Search by name"
            type="search"
            value={searchText}
          />
        </label>
        <label>
          <span>Category</span>
          <select
            aria-label="Filter products by category"
            disabled={categoriesLoading || Boolean(categoriesError)}
            onChange={(event) =>
              updateParams({ categoryId: event.target.value || null, page: 0 })
            }
            value={state.categoryId === null ? '' : String(state.categoryId)}
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Availability</span>
          <select
            onChange={(event) => {
              const value =
                event.target.value === 'inStock'
                  ? true
                  : event.target.value === 'outOfStock'
                    ? false
                    : null;
              updateParams({ inStock: value, page: 0 });
            }}
            value={availability}
          >
            <option value="all">All stock</option>
            <option value="inStock">In stock</option>
            <option value="outOfStock">Out of stock</option>
          </select>
        </label>
        <label>
          <span>Sort by</span>
          <select
            onChange={(event) => {
              const [sortBy, direction] = event.target.value.split(':');
              updateParams({ sortBy, direction, page: 0 });
            }}
            value={`${state.sortBy}:${state.direction}`}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>
      </div>

      <form className="admin-price-filter" noValidate onSubmit={applyPriceRange}>
        <label>
          <span>Minimum price</span>
          <input
            aria-invalid={Boolean(priceValidation)}
            min="0"
            onChange={(event) => {
              setMinimumPrice(event.target.value);
              setPriceError('');
            }}
            step="any"
            type="number"
            value={minimumPrice}
          />
        </label>
        <label>
          <span>Maximum price</span>
          <input
            aria-invalid={Boolean(priceValidation)}
            min="0"
            onChange={(event) => {
              setMaximumPrice(event.target.value);
              setPriceError('');
            }}
            step="any"
            type="number"
            value={maximumPrice}
          />
        </label>
        <button className="button button--secondary" type="submit">Apply price</button>
        <button
          className="text-button"
          onClick={() => {
            setMinimumPrice('');
            setMaximumPrice('');
            setPriceError('');
            updateParams({ minPrice: null, maxPrice: null, page: 0 });
          }}
          type="button"
        >
          Clear price
        </button>
        {priceValidation ? <p role="alert">{priceValidation}</p> : null}
        {categoriesError ? (
          <div className="admin-inline-error" role="alert">
            <span>{categoriesError.message}</span>
            <button className="text-button" onClick={retryCategories} type="button">Retry categories</button>
          </div>
        ) : null}
      </form>

      <div aria-live="polite" className="admin-result-count">
        {loading ? 'Loading products…' : `${totalProducts} products`}
      </div>
      {loading ? <LoadingState label="Loading products…" /> : null}
      {!loading && error ? <ErrorState error={error} onRetry={retry} /> : null}
      {!loading && !error && !priceValidation && products.length === 0 ? (
        <EmptyState title="No products found">Try another search or clear a filter.</EmptyState>
      ) : null}
      {!loading && !error && !priceValidation && products.length > 0 ? (
        <>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">Product</th>
                  <th className="admin-table__numeric" scope="col">Unit price</th>
                  <th className="admin-table__numeric" scope="col">Available stock</th>
                  <th scope="col">Availability</th>
                  <th scope="col"><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product.id}>
                    <td data-label="ID">#{product.id}</td>
                    <th data-label="Product" scope="row">{product.name}</th>
                    <td className="admin-table__numeric" data-label="Unit price">
                      {formatPrice(product.price)}
                    </td>
                    <td className="admin-table__numeric" data-label="Available stock">
                      {product.stockQuantity}
                    </td>
                    <td data-label="Availability">
                      <span className={product.stockQuantity > 0 ? 'admin-availability' : 'admin-availability admin-availability--empty'}>
                        {product.stockQuantity > 0 ? 'In stock' : 'Out of stock'}
                      </span>
                    </td>
                    <td data-label="Actions" className="admin-table__actions">
                      <Link className="text-link" to={`/admin/products/${product.id}/edit`}>Edit</Link>
                      <button
                        className="text-button"
                        disabled={deletingId === product.id}
                        onClick={() => removeProduct(product)}
                        type="button"
                      >
                        {deletingId === product.id ? 'Deleting…' : 'Delete'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {totalPages > 1 ? (
            <nav aria-label="Product management pages" className="admin-pagination">
              <button
                disabled={state.page === 0}
                onClick={() => updateParams({ page: state.page - 1 })}
                type="button"
              >
                Previous
              </button>
              {pages.map((page) => (
                <button
                  aria-current={page === state.page ? 'page' : undefined}
                  aria-label={`Page ${page + 1}`}
                  key={page}
                  onClick={() => updateParams({ page })}
                  type="button"
                >
                  {page + 1}
                </button>
              ))}
              <button
                disabled={state.page >= totalPages - 1}
                onClick={() => updateParams({ page: state.page + 1 })}
                type="button"
              >
                Next
              </button>
              <label>
                <span>Per page</span>
                <select
                  onChange={(event) => updateParams({ size: Number(event.target.value), page: 0 })}
                  value={state.size}
                >
                  {PAGE_SIZES.map((size) => (
                    <option key={size} value={size}>{size}</option>
                  ))}
                  {!PAGE_SIZES.includes(state.size) ? <option value={state.size}>{state.size}</option> : null}
                </select>
              </label>
            </nav>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
