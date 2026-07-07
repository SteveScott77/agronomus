import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { supabase } from '../lib/supabase';
import type { Company } from '../lib/types';
import { useAuth } from './AuthProvider';

const STORAGE_KEY = 'agronomus.activeCompanyId';

type CompanyContextValue = {
  companies: Company[];
  activeCompany: Company | null;
  loading: boolean;
  selectCompany: (id: string | null) => void;
  refreshCompanies: () => Promise<void>;
};

const CompanyContext = createContext<CompanyContextValue>({
  companies: [],
  activeCompany: null,
  loading: true,
  selectCompany: () => {},
  refreshCompanies: async () => {},
});

export function CompanyProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [activeId, setActiveId] = useState<string | null>(
    () => localStorage.getItem(STORAGE_KEY),
  );
  const [loading, setLoading] = useState(true);

  const refreshCompanies = useCallback(async () => {
    if (!user) {
      setCompanies([]);
      setLoading(false);
      return;
    }
    const { data, error } = await supabase
      .from('companies')
      .select('*')
      .order('name');
    if (!error && data) setCompanies(data as Company[]);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    setLoading(true);
    refreshCompanies();
  }, [refreshCompanies]);

  const selectCompany = (id: string | null) => {
    setActiveId(id);
    if (id) localStorage.setItem(STORAGE_KEY, id);
    else localStorage.removeItem(STORAGE_KEY);
  };

  const activeCompany =
    companies.find((c) => c.id === activeId) ?? null;

  return (
    <CompanyContext.Provider
      value={{ companies, activeCompany, loading, selectCompany, refreshCompanies }}
    >
      {children}
    </CompanyContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCompany() {
  return useContext(CompanyContext);
}

/** Like useCompany, but the caller guarantees a company is selected (inside AppLayout). */
// eslint-disable-next-line react-refresh/only-export-components
export function useActiveCompany(): Company {
  const { activeCompany } = useCompany();
  if (!activeCompany) throw new Error('No active company selected');
  return activeCompany;
}
