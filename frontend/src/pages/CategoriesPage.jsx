import { Link } from 'react-router-dom';
import EmptyState from '../components/common/EmptyState';
import ErrorState from '../components/common/ErrorState';
import LoadingState from '../components/common/LoadingState';
import useCategories from '../hooks/useCategories';

export default function CategoriesPage() {
  const { categories, loading, error, retry } = useCategories();

  return (
    <>
      <header className="categories-hero">
        <div className="page-gutter categories-hero__inner">
          <p className="eyebrow">Browse by interest</p>
          <h1>Good things,<br />grouped simply.</h1>
          <p>Explore the real categories currently available in the store.</p>
        </div>
      </header>
      <main className="categories-page page-gutter">
        <p aria-live="polite" className="categories-count">
          {loading
            ? 'Loading categories…'
            : `${categories.length} ${categories.length === 1 ? 'category' : 'categories'}`}
        </p>
        {loading ? <LoadingState label="Loading categories…" /> : null}
        {!loading && error ? <ErrorState error={error} onRetry={retry} /> : null}
        {!loading && !error && categories.length === 0 ? (
          <EmptyState title="No categories yet">
            Categories will appear here when they are available from the store.
          </EmptyState>
        ) : null}
        {!loading && !error && categories.length > 0 ? (
          <div className="category-list">
            {categories.map((category, index) => (
              <article
                className={`category-entry category-entry--${index % 2 === 0 ? 'blue' : 'pink'}`}
                key={category.id}
              >
                <p className="eyebrow">Category {String(index + 1).padStart(2, '0')}</p>
                <h2>{category.name}</h2>
                {category.description ? <p>{category.description}</p> : null}
                <Link
                  aria-label={`Browse ${category.name} products`}
                  className="text-link"
                  to={`/products?categoryId=${encodeURIComponent(category.id)}`}
                >
                  Browse this category <span aria-hidden="true">↗</span>
                </Link>
              </article>
            ))}
          </div>
        ) : null}
      </main>
    </>
  );
}
