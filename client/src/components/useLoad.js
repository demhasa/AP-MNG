import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';

// Loads data from the API whenever the url changes.
// Returns the data, the error message, the loading flag and a reload function.
export default function useLoad(url) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const reload = useCallback(() => {
    setLoading(true);
    setError('');
    return api.get(url)
      .then((result) => setData(result))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [url]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, error, loading, reload };
}
