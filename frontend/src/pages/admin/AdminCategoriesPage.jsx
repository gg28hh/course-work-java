import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { deleteCategory, getCategories } from '../../api/categoryApi';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import LoadingState from '../../components/common/LoadingState';

const PAGE_SIZES = [10, 25, 50, 100];

export default function AdminCategoriesPage() {
  const location = useLocation();
  const [categories, setCategories] = useState([]);
  const [totalCategories, setTotalCategories] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [sortBy, setSortBy] = useState('id');
  const [direction, setDirection] = useState('asc');
  const [searchText, setSearchText] = useState('');
  const [searchName, setSearchName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryNumber, setRetryNumber] = useState(0);
  const [deletingId, setDeletingId] = useState(null);
  const [rowError, setRowError] = useState('');
  const [notice, setNotice] = useState(location.state?.adminNotice || '');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(0);
      setSearchName(searchText.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchText]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setError(null);
    getCategories(
      {
        ...(searchName ? { name: searchName } : {}),
        page,
        size: pageSize,
        sortBy,
        direction,
      },
      { signal: controller.signal },
    )
      .then((result) => {
        if (!active || controller.signal.aborted) return;
        if (
          !Array.isArray(result?.categories) ||
          !Number.isSafeInteger(Number(result?.totalCategories)) ||
          !Number.isSafeInteger(Number(result?.totalPages))
        ) {
          throw new Error('The category response had an unexpected format.');
        }
        const pages = Number(result.totalPages);
        if (pages > 0 && page >= pages) {
          setPage(pages - 1);
          return;
        }
        if (pages === 0 && page !== 0) {
          setPage(0);
          return;
        }
        setCategories(result.categories);
        setTotalCategories(Number(result.totalCategories));
        setTotalPages(pages);
        setLoading(false);
      })
      .catch((requestError) => {
        if (
          !active ||
          controller.signal.aborted ||
          requestError?.kind === 'aborted'
        ) {
          return;
        }
        setError(requestError);
        setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [searchName, page, pageSize, sortBy, direction, retryNumber]);

  async function removeCategory(category) {
    const confirmed = window.confirm(
      `Delete "${category.name}" (category #${category.id})? Products associated with it may prevent deletion; no product links will be removed automatically.`,
    );
    if (!confirmed) return;

    setDeletingId(category.id);
    setRowError('');
    setNotice('');
    try {
      await deleteCategory(category.id);
      setNotice(`Category "${category.name}" was deleted.`);
      if (categories.length === 1 && page > 0) {
        setPage((current) => current - 1);
      } else {
        setRetryNumber((value) => value + 1);
      }
    } catch (requestError) {
      if (requestError?.kind !== 'aborted') {
        setRowError(requestError.message || 'The category could not be deleted.');
      }
    } finally {
      setDeletingId(null);
    }
  }

  function changeSort(event) {
    const [field, order] = event.target.value.split(':');
    setSortBy(field);
    setDirection(order);
    setPage(0);
  }

  return (
    <section className="admin-page">
      <header className="admin-page__heading">
        <div>
          <p className="eyebrow">Catalogue organization</p>
          <h1>CATEGORIES</h1>
          <p>Manage the real category records used to group products.</p>
        </div>
        <Link className="button" to="/admin/categories/new">Add category</Link>
      </header>

      {notice ? <p className="admin-feedback admin-feedback--success" role="status">{notice}</p> : null}
      {rowError ? <p className="admin-feedback admin-feedback--error" role="alert">{rowError}</p> : null}

      <div className="admin-toolbar admin-toolbar--categories">
        <label>
          <span>Search categories</span>
          <input
            autoComplete="off"
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Search by name"
            type="search"
            value={searchText}
          />
        </label>
        <label>
          <span>Sort by</span>
          <select onChange={changeSort} value={`${sortBy}:${direction}`}>
            <option value="id:asc">ID: low to high</option>
            <option value="id:desc">ID: high to low</option>
            <option value="name:asc">Name A–Z</option>
            <option value="name:desc">Name Z–A</option>
          </select>
        </label>
      </div>

      <div aria-live="polite" className="admin-result-count">
        {loading ? 'Loading categories…' : `${totalCategories} categories`}
      </div>
      {loading ? <LoadingState label="Loading categories…" /> : null}
      {!loading && error ? (
        <ErrorState
          error={error}
          onRetry={() => setRetryNumber((value) => value + 1)}
        />
      ) : null}
      {!loading && !error && categories.length === 0 ? (
        <EmptyState title="No categories found">
          Create a category or try a different search.
        </EmptyState>
      ) : null}
      {!loading && !error && categories.length > 0 ? (
        <>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">Name</th>
                  <th scope="col">Description</th>
                  <th scope="col"><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {categories.map((category) => (
                  <tr key={category.id}>
                    <td data-label="ID">#{category.id}</td>
                    <th data-label="Name" scope="row">{category.name}</th>
                    <td data-label="Description">{category.description || '—'}</td>
                    <td className="admin-table__actions" data-label="Actions">
                      <Link className="text-link" to={`/admin/categories/${category.id}/edit`}>Edit</Link>
                      <button
                        className="text-button"
                        disabled={deletingId === category.id}
                        onClick={() => removeCategory(category)}
                        type="button"
                      >
                        {deletingId === category.id ? 'Deleting…' : 'Delete'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <nav aria-label="Category management pages" className="admin-pagination">
            <button disabled={page === 0} onClick={() => setPage((value) => value - 1)} type="button">
              Previous
            </button>
            <span aria-current="page">Page {page + 1} of {Math.max(totalPages, 1)}</span>
            <button
              disabled={page >= totalPages - 1}
              onClick={() => setPage((value) => value + 1)}
              type="button"
            >
              Next
            </button>
            <label>
              <span>Per page</span>
              <select
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(0);
                }}
                value={pageSize}
              >
                {PAGE_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}
              </select>
            </label>
          </nav>
        </>
      ) : null}
    </section>
  );
}
