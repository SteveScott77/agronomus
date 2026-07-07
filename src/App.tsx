import { Navigate, Route, Routes } from 'react-router-dom';
import { Center, Loader } from '@mantine/core';
import type { ReactNode } from 'react';

import { useAuth } from './context/AuthProvider';
import { CompanyProvider, useCompany } from './context/CompanyProvider';
import { supabaseConfigured } from './lib/supabase';

import SetupNotice from './pages/SetupNotice';
import SignIn from './pages/auth/SignIn';
import SignUp from './pages/auth/SignUp';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import CompanySelect from './pages/CompanySelect';
import AppLayout from './components/AppLayout';
import Dashboard from './pages/Dashboard';
import FieldsPage from './pages/fields/FieldsPage';
import WorksheetsPage from './pages/worksheets/WorksheetsPage';
import WorksheetWizard from './pages/worksheets/WorksheetWizard';
import WorksheetPrint from './pages/worksheets/WorksheetPrint';
import MasterDataHome from './pages/masterdata/MasterDataHome';
import PartnersPage from './pages/masterdata/PartnersPage';
import MapDevPreview from './pages/dev/MapDevPreview';
import AssetCategoriesPage from './pages/masterdata/AssetCategoriesPage';
import AssetsPage from './pages/masterdata/AssetsPage';
import MaterialsPage from './pages/masterdata/MaterialsPage';
import WorkTypesPage from './pages/masterdata/WorkTypesPage';

function FullPageLoader() {
  return (
    <Center h="100vh">
      <Loader size="lg" />
    </Center>
  );
}

function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader />;
  if (!user) return <Navigate to="/bejelentkezes" replace />;
  return <>{children}</>;
}

function RequireCompany({ children }: { children: ReactNode }) {
  const { activeCompany, loading } = useCompany();
  if (loading) return <FullPageLoader />;
  if (!activeCompany) return <Navigate to="/cegvalasztas" replace />;
  return <>{children}</>;
}

export default function App() {
  if (!supabaseConfigured) return <SetupNotice />;

  return (
    <Routes>
      {import.meta.env.DEV && <Route path="/dev/terkep" element={<MapDevPreview />} />}
      <Route path="/bejelentkezes" element={<SignIn />} />
      <Route path="/regisztracio" element={<SignUp />} />
      <Route path="/elfelejtett-jelszo" element={<ForgotPassword />} />
      <Route path="/uj-jelszo" element={<ResetPassword />} />

      <Route
        path="*"
        element={
          <RequireAuth>
            <CompanyProvider>
              <Routes>
                <Route path="/cegvalasztas" element={<CompanySelect />} />
                <Route
                  path="*"
                  element={
                    <RequireCompany>
                      <Routes>
                        <Route element={<AppLayout />}>
                          <Route path="/otthon" element={<Dashboard />} />
                          <Route path="/teruletek" element={<FieldsPage />} />
                          <Route path="/munkalapok" element={<WorksheetsPage />} />
                          <Route path="/munkalapok/uj" element={<WorksheetWizard />} />
                          <Route path="/munkalapok/:id" element={<WorksheetWizard />} />
                          <Route path="/torzsadatok" element={<MasterDataHome />} />
                          <Route path="/torzsadatok/partnerek" element={<PartnersPage />} />
                          <Route path="/torzsadatok/eszkoz-kategoriak" element={<AssetCategoriesPage />} />
                          <Route path="/torzsadatok/eszkozok" element={<AssetsPage />} />
                          <Route path="/torzsadatok/anyagok" element={<MaterialsPage />} />
                          <Route path="/torzsadatok/munkatipusok" element={<WorkTypesPage />} />
                          <Route path="*" element={<Navigate to="/otthon" replace />} />
                        </Route>
                        <Route
                          path="/munkalapok/:id/nyomtatas"
                          element={<WorksheetPrint />}
                        />
                      </Routes>
                    </RequireCompany>
                  }
                />
              </Routes>
            </CompanyProvider>
          </RequireAuth>
        }
      />
    </Routes>
  );
}
