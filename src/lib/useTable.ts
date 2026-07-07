import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';

/**
 * Generic loader for a company-scoped table.
 * Returns rows, loading flag and a refetch function.
 */
export function useTable<T>(
  table: string,
  companyId: string | undefined,
  options?: { select?: string; orderBy?: string; ascending?: boolean },
) {
  const select = options?.select ?? '*';
  const orderBy = options?.orderBy ?? 'name';
  const ascending = options?.ascending ?? true;

  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    if (!companyId) return;
    setLoading(true);
    const { data, error: err } = await supabase
      .from(table)
      .select(select)
      .eq('company_id', companyId)
      .order(orderBy, { ascending });
    if (err) {
      setError(err.message);
    } else {
      setRows((data ?? []) as T[]);
      setError(null);
    }
    setLoading(false);
  }, [table, companyId, select, orderBy, ascending]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { rows, loading, error, refetch };
}
