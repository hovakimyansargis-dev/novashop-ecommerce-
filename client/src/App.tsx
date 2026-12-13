import { CssBaseline, ThemeProvider } from '@mui/material';
import { useMemo } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { AppSnackbar } from './components/AppSnackbar';
import { AuthDialog } from './components/AuthDialog';
import { CatalogPage } from './pages/CatalogPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { ComparePage } from './pages/ComparePage';
import { CouponsAdminPage } from './pages/CouponsAdminPage';
import { CustomerProfilePage } from './pages/CustomerProfilePage';
import { CustomersPage } from './pages/CustomersPage';
import { DashboardPage } from './pages/DashboardPage';
import { DemandAdminPage } from './pages/DemandAdminPage';
import { InfoPage } from './pages/InfoPage';
import { LoginPage } from './pages/LoginPage';
import { MyOrdersPage } from './pages/MyOrdersPage';
import { OrdersPage } from './pages/OrdersPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ProductsPage } from './pages/ProductsPage';
import { PromosPage } from './pages/PromosPage';
import { PromotionsAdminPage } from './pages/PromotionsAdminPage';
import { StorefrontPage } from './pages/StorefrontPage';
import { WishlistPage } from './pages/WishlistPage';
import { useAppSelector } from './store/store';
import { buildAppTheme } from './theme';

export function App() {
  const { user } = useAppSelector((state) => state.auth);
  const { preset, accent, adminStorePreview } = useAppSelector((state) => state.theme);
  const isAdmin = user?.role === 'admin';
  const showAdminPages = isAdmin && !adminStorePreview;

  const activeTheme = useMemo(() => buildAppTheme(preset, accent), [preset, accent]);

  return (
    <ThemeProvider theme={activeTheme}>
      <CssBaseline />
      <BrowserRouter>
        <AppLayout>
          <Routes>
            <Route path="/" element={<StorefrontPage />} />
            <Route path="/catalog" element={<CatalogPage />} />
            <Route path="/promos" element={<PromosPage />} />
            <Route path="/wishlist" element={<WishlistPage />} />
            <Route path="/compare" element={<ComparePage />} />
            <Route path="/info/:topic" element={<InfoPage />} />
            <Route path="/products/:id" element={<ProductDetailPage />} />
            <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
            <Route
              path="/my-orders"
              element={user ? <MyOrdersPage /> : <Navigate to="/login" replace />}
            />
            <Route
              path="/orders"
              element={
                !user ? (
                  <Navigate to="/login" replace />
                ) : showAdminPages ? (
                  <OrdersPage />
                ) : (
                  <MyOrdersPage />
                )
              }
            />
            <Route
              path="/dashboard"
              element={showAdminPages ? <DashboardPage /> : <Navigate to="/" replace />}
            />
            <Route
              path="/demand"
              element={showAdminPages ? <DemandAdminPage /> : <Navigate to="/" replace />}
            />
            <Route
              path="/products"
              element={showAdminPages ? <ProductsPage /> : <Navigate to="/" replace />}
            />
            <Route
              path="/categories"
              element={showAdminPages ? <CategoriesPage /> : <Navigate to="/" replace />}
            />
            <Route
              path="/customers"
              element={showAdminPages ? <CustomersPage /> : <Navigate to="/" replace />}
            />
            <Route
              path="/customers/:id"
              element={showAdminPages ? <CustomerProfilePage /> : <Navigate to="/" replace />}
            />
            <Route
              path="/promotions"
              element={showAdminPages ? <PromotionsAdminPage /> : <Navigate to="/" replace />}
            />
            <Route
              path="/coupons"
              element={showAdminPages ? <CouponsAdminPage /> : <Navigate to="/" replace />}
            />
          </Routes>
        </AppLayout>
        <AppSnackbar />
        <AuthDialog />
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
