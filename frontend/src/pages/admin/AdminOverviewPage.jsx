import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getCategories } from '../../api/categoryApi';
import { getProducts } from '../../api/productApi';
import { getUsers } from '../../api/userApi';

const INITIAL_METRICS = {
  totalProducts: { value: null, error: null },
  inStock: { value: null, error: null },
  outOfStock: { value: null, error: null },
  categories: { value: null, error: null },
  customers: { value: null, error: null },
};

function productTotal(result) {
  if (!Number.isSafeInteger(Number(result?.totalProducts)) || Number(result.totalProducts) < 0) {
    throw new Error('The product count response was invalid.');
  }
  return Number(result.totalProducts);
}

export default function AdminOverviewPage() {
  const [metrics, setMetrics] = useState(INITIAL_METRICS);
  const [loading, setLoading] = useState(true);
  const [retryNumber, setRetryNumber] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setMetrics(INITIAL_METRICS);

    const loadMetric = async (key, request, readValue) => {
      try {
        const result = await request;
        if (!active || controller.signal.aborted) return;
        setMetrics((current) => ({
          ...current,
          [key]: { value: readValue(result), error: null },
        }));
      } catch (error) {
        if (!active || controller.signal.aborted || error?.kind === 'aborted') return;
        setMetrics((current) => ({
          ...current,
          [key]: { value: null, error: error.message || 'This total is unavailable.' },
        }));
      }
    };

    Promise.all([
      loadMetric(
        'totalProducts',
        getProducts({ page: 0, size: 1, sortBy: 'id', direction: 'asc' }, { signal: controller.signal }),
        productTotal,
      ),
      loadMetric(
        'inStock',
        getProducts({ inStock: true, page: 0, size: 1, sortBy: 'id', direction: 'asc' }, { signal: controller.signal }),
        productTotal,
      ),
      loadMetric(
        'outOfStock',
        getProducts({ inStock: false, page: 0, size: 1, sortBy: 'id', direction: 'asc' }, { signal: controller.signal }),
        productTotal,
      ),
      loadMetric(
        'categories',
        getCategories({ page: 0, size: 1, sortBy: 'id', direction: 'asc' }, { signal: controller.signal }),
        (result) => {
          if (!Number.isSafeInteger(Number(result?.totalCategories)) || Number(result.totalCategories) < 0) {
            throw new Error('The category count response was invalid.');
          }
          return Number(result.totalCategories);
        },
      ),
      loadMetric('customers', getUsers({ signal: controller.signal }), (result) => {
        if (!Array.isArray(result)) {
          throw new Error('The customer response was invalid.');
        }
        return result.length;
      }),
    ]).finally(() => {
      if (active && !controller.signal.aborted) setLoading(false);
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [retryNumber]);

  const summary = [
    { key: 'totalProducts', label: 'Products', to: '/admin/products' },
    { key: 'inStock', label: 'In stock', to: '/admin/products?inStock=true' },
    { key: 'outOfStock', label: 'Out of stock', to: '/admin/products?inStock=false' },
    { key: 'categories', label: 'Categories', to: '/admin/categories' },
    { key: 'customers', label: 'Customers', to: '/admin/customers' },
  ];

  return (
    <section className="admin-page">
      <header className="admin-page__heading">
        <div>
          <p className="eyebrow">Common Goods · Store management</p>
          <h1>STORE OVERVIEW</h1>
          <p>Current records reported by the coursework API.</p>
        </div>
      </header>

      <dl aria-label="Current store totals" className="admin-metrics">
        {summary.map(({ key, label, to }) => (
          <div className="admin-metric" key={key}>
            <dt>{label}</dt>
            <dd>
              {metrics[key].value !== null
                ? <Link to={to}>{metrics[key].value}</Link>
                : loading
                  ? <span role="status">Loading</span>
                  : <span aria-label={`${label} unavailable`}>—</span>}
            </dd>
            {metrics[key].error ? <p role="alert">{metrics[key].error}</p> : null}
          </div>
        ))}
      </dl>
      {!loading && Object.values(metrics).some((metric) => metric.error) ? (
        <button
          className="text-button"
          onClick={() => setRetryNumber((value) => value + 1)}
          type="button"
        >
          Refresh unavailable totals
        </button>
      ) : null}

      <nav aria-label="Administration actions" className="admin-actions">
        <Link className="button" to="/admin/products/new">Add product</Link>
        <Link className="button button--secondary" to="/admin/products?inStock=false">
          Manage out-of-stock products
        </Link>
        <Link className="text-link" to="/admin/categories">Manage categories</Link>
        <Link className="text-link" to="/admin/customers">View customers</Link>
        <Link className="text-link" to="/admin/orders">Manage customer orders</Link>
      </nav>

      <p className="admin-note">
        Order data is customer-scoped in the current API. This overview does not
        claim global order or revenue statistics.
      </p>
    </section>
  );
}
