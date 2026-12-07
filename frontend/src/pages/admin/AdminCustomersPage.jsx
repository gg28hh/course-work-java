import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getUsers } from '../../api/userApi';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import LoadingState from '../../components/common/LoadingState';
import { formatDate } from '../../utils/formatDate';

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryNumber, setRetryNumber] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setError(null);
    getUsers({ signal: controller.signal })
      .then((result) => {
        if (!active || controller.signal.aborted) return;
        if (!Array.isArray(result)) {
          throw new Error('The customer response had an unexpected format.');
        }
        setCustomers(result);
        setLoading(false);
      })
      .catch((requestError) => {
        if (!active || controller.signal.aborted || requestError?.kind === 'aborted') return;
        setError(requestError);
        setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [retryNumber]);

  const visibleCustomers = useMemo(() => {
    const normalized = search.trim().toLocaleLowerCase();
    if (!normalized) return customers;
    return customers.filter((customer) =>
      [
        customer.id,
        customer.firstName,
        customer.lastName,
        customer.email,
      ].some((value) => String(value ?? '').toLocaleLowerCase().includes(normalized)),
    );
  }, [customers, search]);

  return (
    <section className="admin-page">
      <header className="admin-page__heading">
        <div>
          <p className="eyebrow">Customer records</p>
          <h1>CUSTOMERS</h1>
          <p>Inspect registered customer profiles without changing the storefront selection.</p>
        </div>
      </header>

      <div className="admin-toolbar admin-toolbar--customers">
        <label>
          <span>Search customers</span>
          <input
            autoComplete="off"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Name, email or ID"
            type="search"
            value={search}
          />
        </label>
        <p aria-live="polite">
          {loading ? 'Loading customers…' : `${visibleCustomers.length} of ${customers.length} customers`}
        </p>
      </div>

      {loading ? <LoadingState label="Loading customers…" /> : null}
      {!loading && error ? (
        <ErrorState error={error} onRetry={() => setRetryNumber((value) => value + 1)} />
      ) : null}
      {!loading && !error && visibleCustomers.length === 0 ? (
        <EmptyState title={customers.length ? 'No customers matched' : 'No customers yet'}>
          {customers.length ? 'Try another name, email or ID.' : 'Customer profiles will appear when created.'}
        </EmptyState>
      ) : null}
      {!loading && !error && visibleCustomers.length > 0 ? (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">Customer</th>
                <th scope="col">Email</th>
                <th scope="col">Created</th>
                <th scope="col"><span className="visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {visibleCustomers.map((customer) => (
                <tr key={customer.id}>
                  <td data-label="ID">#{customer.id}</td>
                  <th data-label="Customer" scope="row">
                    {customer.firstName} {customer.lastName}
                  </th>
                  <td data-label="Email">{customer.email}</td>
                  <td data-label="Created">{customer.createdAt ? formatDate(customer.createdAt) : '—'}</td>
                  <td className="admin-table__actions" data-label="Actions">
                    <Link className="text-link" to={`/admin/customers/${customer.id}`}>View customer</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <p className="admin-note">
        The user API returns the complete customer collection. Search above is
        local and no unsupported server-side customer filters are sent.
      </p>
    </section>
  );
}
