import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ApiError } from '../api/apiClient';
import { getProduct } from '../api/productApi';
import EmptyState from '../components/common/EmptyState';
import ErrorState from '../components/common/ErrorState';
import LoadingState from '../components/common/LoadingState';
import AddToCartButton from '../components/product/AddToCartButton';
import ProductImage from '../components/product/ProductImage';
import { formatPrice } from '../utils/formatPrice';
import { MAX_BACKEND_INTEGER } from '../utils/productCatalogue';

export default function ProductDetailsPage() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [quantity, setQuantity] = useState('1');
  const [quantityError, setQuantityError] = useState('');
  const [retryNumber, setRetryNumber] = useState(0);
  const requestId = useRef(0);

  useEffect(() => {
    const currentRequestId = ++requestId.current;
    const controller = new AbortController();
    const productId = Number(id);

    setProduct(null);
    setError(null);
    setNotFound(false);
    setQuantity('1');
    setQuantityError('');

    if (
      !Number.isSafeInteger(productId) ||
      productId <= 0 ||
      productId > MAX_BACKEND_INTEGER
    ) {
      setLoading(false);
      setNotFound(true);
      return () => controller.abort();
    }

    setLoading(true);
    getProduct(productId, { signal: controller.signal })
      .then((result) => {
        if (controller.signal.aborted || currentRequestId !== requestId.current) {
          return;
        }
        if (!result || Number(result.id) !== productId) {
          throw new Error('The product response had an unexpected format.');
        }
        setProduct(result);
        setLoading(false);
      })
      .catch((requestError) => {
        if (
          controller.signal.aborted ||
          currentRequestId !== requestId.current ||
          requestError?.kind === 'aborted'
        ) {
          return;
        }
        if (requestError instanceof ApiError && requestError.status === 404) {
          setNotFound(true);
        } else {
          setError(requestError);
        }
        setLoading(false);
      });

    return () => controller.abort();
  }, [id, retryNumber]);

  function changeQuantity(event) {
    const value = event.target.value;
    setQuantity(value);
    const parsed = Number(value);
    if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(parsed)) {
      setQuantityError('Enter a whole quantity of at least one.');
    } else if (parsed > Number(product?.stockQuantity)) {
      setQuantityError('Quantity cannot exceed the currently available stock.');
    } else {
      setQuantityError('');
    }
  }

  if (loading) {
    return <LoadingState label="Loading product details…" />;
  }

  if (notFound) {
    return (
      <section className="content-page page-gutter product-not-found">
        <EmptyState title="This product could not be found">
          It may have been removed or the product link may be incorrect.
        </EmptyState>
        <Link className="text-link" to="/products">Return to products</Link>
      </section>
    );
  }

  if (error) {
    return (
      <section className="content-page page-gutter product-detail-error">
        <ErrorState error={error} onRetry={() => setRetryNumber((value) => value + 1)} />
        <Link className="text-link" to="/products">Return to products</Link>
      </section>
    );
  }

  if (!product) {
    return null;
  }

  const availableStock = Number(product.stockQuantity);
  const inStock = Number.isFinite(availableStock) && availableStock > 0;
  const parsedQuantity = Number(quantity);
  const quantityIsValid =
    /^[1-9]\d*$/.test(quantity) &&
    Number.isSafeInteger(parsedQuantity) &&
    parsedQuantity <= availableStock &&
    !quantityError;

  return (
    <article className="product-detail page-gutter">
      <Link className="product-detail__back" to="/products">
        <span aria-hidden="true">←</span> Back to products
      </Link>
      <div className="product-detail__layout">
        <div className="product-detail__image">
          <ProductImage
            alt={product.name}
            productId={product.id}
            src={product.imageUrl}
          />
        </div>
        <div className="product-detail__information">
          <p className="eyebrow">The current collection</p>
          <h1>{product.name}</h1>
          <p className="product-detail__price">{formatPrice(product.price)}</p>
          <p className="product-detail__description">
            {product.description || 'No description is available for this product.'}
          </p>
          <p className={inStock ? 'product-detail__stock' : 'product-detail__stock product-detail__stock--empty'}>
            {inStock
              ? `${availableStock} available now`
              : 'Currently out of stock'}
          </p>
          <p className="product-detail__stock-note">
            Availability can change before checkout.
          </p>
          {inStock ? (
            <div className="product-detail__purchase">
              <label htmlFor="product-quantity">Quantity</label>
              <input
                aria-describedby={quantityError ? 'product-quantity-error' : undefined}
                aria-invalid={Boolean(quantityError)}
                id="product-quantity"
                max={availableStock}
                min="1"
                onChange={changeQuantity}
                step="1"
                type="number"
                value={quantity}
              />
              {quantityError ? (
                <p className="filter-validation" id="product-quantity-error" role="alert">
                  {quantityError}
                </p>
              ) : null}
              <AddToCartButton
                disabled={!quantityIsValid}
                productId={product.id}
                productName={product.name}
                quantity={parsedQuantity}
              />
            </div>
          ) : (
            <button className="button product-detail__unavailable" disabled type="button">
              Out of stock
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
