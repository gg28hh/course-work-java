import { useCallback, useEffect, useRef, useState } from 'react';
import { getCategories } from '../api/categoryApi';

async function loadAllCategories(signal) {
  const categories = [];
  let page = 0;
  let totalPages = 1;

  while (page < totalPages) {
    const result = await getCategories(
      { page, size: 100, sortBy: 'name', direction: 'asc' },
      { signal },
    );
    if (signal.aborted) {
      return [];
    }
    if (
      !Array.isArray(result?.categories) ||
      !Number.isSafeInteger(Number(result?.totalPages)) ||
      Number(result.totalPages) < 0
    ) {
      throw new Error('The category response had an unexpected format.');
    }

    categories.push(...result.categories);
    totalPages = Number(result.totalPages);
    page += 1;
  }

  return categories;
}

export default function useCategories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [requestNumber, setRequestNumber] = useState(0);
  const requestId = useRef(0);

  useEffect(() => {
    const currentRequestId = ++requestId.current;
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    loadAllCategories(controller.signal)
      .then((result) => {
        if (
          currentRequestId !== requestId.current ||
          controller.signal.aborted
        ) {
          return;
        }
        setCategories(result);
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
  }, [requestNumber]);

  const retry = useCallback(() => {
    setRequestNumber((number) => number + 1);
  }, []);

  return { categories, loading, error, retry };
}
