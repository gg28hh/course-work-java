import { Route, Routes } from 'react-router-dom';
import Layout from './components/layout/Layout';
import HomePage from './pages/HomePage';
import NotFoundPage from './pages/NotFoundPage';
import PlaceholderPage from './pages/PlaceholderPage';
import ProductsPage from './pages/ProductsPage';
import ProductDetailsPage from './pages/ProductDetailsPage';
import CategoriesPage from './pages/CategoriesPage';
import ProfilePage from './pages/ProfilePage';

function Soon({ eyebrow, title }) {
  return (
    <PlaceholderPage
      description="This part of the storefront is intentionally left for a later implementation task."
      eyebrow={eyebrow}
      title={title}
    />
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="products" element={<ProductsPage />} />
        <Route path="products/:id" element={<ProductDetailsPage />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="cart" element={<Soon eyebrow="Your selection" title="Shopping cart" />} />
        <Route path="checkout" element={<Soon eyebrow="Next step" title="Checkout" />} />
        <Route path="orders" element={<Soon eyebrow="Your account" title="Orders" />} />
        <Route path="orders/:id" element={<Soon eyebrow="Order" title="Order details" />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
