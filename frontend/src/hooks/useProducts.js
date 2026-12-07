import { useCallback, useEffect, useState } from 'react';
import { getProducts } from '../api/productApi';

export default function useProducts(pageSize) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [requestNumber, setRequestNumber] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    getProducts(
      { page: 0, size: pageSize, sortBy: 'id', direction: 'asc' },
      { signal: controller.signal },
    )
      .then((result) => {
        if (!Array.isArray(result?.products)) {
          throw new Error('The product response had an unexpected format.');
        }
        setProducts(result.products);
        setLoading(false);
      })
      .catch((requestError) => {
        if (requestError?.kind === 'aborted') {
          return;
        }
        setError(requestError);
        setLoading(false);
      });

    return () => controller.abort();
  }, [pageSize, requestNumber]);

  const retry = useCallback(() => {
    setRequestNumber((number) => number + 1);
  }, []);

  return { products, loading, error, retry };
}
