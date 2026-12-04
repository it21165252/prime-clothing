import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import { IntroProvider } from './contexts/IntroContext';
import { CatalogProvider } from './contexts/CatalogContext';
import { AdminGuard } from './components/admin/AdminGuard';
import { AnnouncementBar } from './components/AnnouncementBar';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { ScrollToTop } from './components/ScrollToTop';
import HomePage from './pages/HomePage';
import CollectionPage from './pages/CollectionPage';
import ProductPage from './pages/ProductPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import OrderConfirmationPage from './pages/OrderConfirmationPage';
import AuthPage from './pages/AuthPage';
import ProfilePage from './pages/ProfilePage';
import InfoPage from './pages/InfoPage';
import NotFoundPage from './pages/NotFoundPage';

// Admin is code-split so shoppers never download it.
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const DashboardPage = lazy(() => import('./pages/admin/DashboardPage'));
const OrderManagementPage = lazy(() => import('./pages/admin/OrderManagementPage'));
const UserManagementPage = lazy(() => import('./pages/admin/UserManagementPage'));
const ProductManagementPage = lazy(() => import('./pages/admin/ProductManagementPage'));
const ProductEditorPage = lazy(() => import('./pages/admin/ProductEditorPage'));
const HomepagePage = lazy(() => import('./pages/admin/HomepagePage'));

function AdminFallback() {
  return (
    <div className="grid h-screen place-items-center bg-[#0c0c0c] text-sm text-white/50" role="status">
      Loading admin...
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CatalogProvider>
        <CartProvider>
          <ScrollToTop />
          <Routes>
            <Route
              path="/admin"
              element={
                <AdminGuard>
                  <Suspense fallback={<AdminFallback />}>
                    <AdminLayout />
                  </Suspense>
                </AdminGuard>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="orders" element={<OrderManagementPage />} />
              <Route path="users" element={<UserManagementPage />} />
              <Route path="products" element={<ProductManagementPage />} />
              <Route path="products/new" element={<ProductEditorPage />} />
              <Route path="products/:id" element={<ProductEditorPage />} />
              <Route path="homepage" element={<HomepagePage />} />
            </Route>

            <Route element={<StorefrontLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/collections" element={<CollectionPage />} />
              {/* Old gender collections were removed; send any stale links to Shop All. */}
              <Route path="/collections/men" element={<Navigate to="/collections/all" replace />} />
              <Route path="/collections/women" element={<Navigate to="/collections/all" replace />} />
              <Route path="/collections/:handle" element={<CollectionPage />} />
              <Route path="/search" element={<CollectionPage mode="search" />} />
              <Route path="/products/:slug" element={<ProductPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/order-confirmation/:id" element={<OrderConfirmationPage />} />
              <Route path="/account/login" element={<AuthPage />} />
              <Route path="/account" element={<ProfilePage />} />
              <Route path="/pages/:slug" element={<InfoPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
          <Toaster position="bottom-center" toastOptions={{ style: { borderRadius: 0, fontFamily: 'Inter, sans-serif' } }} />
        </CartProvider>
      </CatalogProvider>
    </AuthProvider>
  );
}

function StorefrontLayout() {
  return (
    <IntroProvider>
      <div className="min-h-screen flex flex-col">
        <AnnouncementBar />
        <Header />
        <main className="flex-1">
          <Outlet />
        </main>
        <Footer />
      </div>
      <CartDrawer />
    </IntroProvider>
  );
}
