import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getProducts } from '../api/productApi';
import {
  buildProductQuery,
  readCatalogueState,
} from '../utils/productCatalogue';

const PAGE_RESET_PARAMS = new Set([
  'name',
  'categoryId',
  'minPrice',
  'maxPrice',
  'inStock',
  'sortBy',
  'direction',
  'size',
]);

export default function useProductCatalogue() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [totalProducts, setTotalProducts] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [requestNumber, setRequestNumber] = useState(0);
  const requestId = useRef(0);

  const state = useMemo(
    () => readCatalogueState(searchParams),
    [searchParams],
  );
  const query = useMemo(() => buildProductQuery(state), [state]);

  useEffect(() => {
    const currentRequestId = ++requestId.current;
    const controller = new AbortController();

    if (state.priceError) {
      setProducts([]);
      setTotalProducts(0);
      setError(null);
      setLoading(false);
      return () => controller.abort();
    }

    setLoading(true);
    setError(null);

    getProducts(query, { signal: controller.signal })
      .then((result) => {
        if (currentRequestId !== requestId.current || controller.signal.aborted) {
          return;
        }
        if (
          !Array.isArray(result?.products) ||
          !Number.isSafeInteger(Number(result?.totalProducts)) ||
          Number(result.totalProducts) < 0
        ) {
          throw new Error('The product response had an unexpected format.');
        }

        const total = Number(result.totalProducts);
        const totalPages = Math.ceil(total / state.size);
        if (total > 0 && state.page >= totalPages) {
          setSearchParams((current) => {
            const next = new URLSearchParams(current);
            next.set('page', String(totalPages - 1));
            return next;
          }, { replace: true });
          return;
        }

        setProducts(result.products);
        setTotalProducts(total);
        setLoading(false);
      })
      .catch((requestError) => {
        if (
          currentRequestId !== requestId.current ||
          controller.signal.aborted ||
          requestError?.kind === 'aborted'
        ) {
          return;
        }
        setError(requestError);
        setLoading(false);
      });

    return () => controller.abort();
  }, [
    query,
    requestNumber,
    setSearchParams,
    state.page,
    state.priceError,
    state.size,
  ]);

  const updateParams = useCallback(
    (updates, { replace = false } = {}) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          Object.entries(updates).forEach(([key, value]) => {
            if (value === null || value === undefined || value === '') {
              next.delete(key);
            } else {
              next.set(key, String(value));
            }
          });

          if (
            updates.page === undefined &&
            Object.keys(updates).some((key) => PAGE_RESET_PARAMS.has(key))
          ) {
            next.set('page', '0');
          }
          return next;
        },
        { replace },
      );
    },
    [setSearchParams],
  );

  const retry = useCallback(() => {
    setRequestNumber((number) => number + 1);
  }, []);

  return {
    products,
    totalProducts,
    totalPages: Math.ceil(totalProducts / state.size),
    loading,
    error,
    retry,
    state,
    updateParams,
  };
}
