import { createBrowserRouter } from 'react-router-dom'
import App from './App'
import { StorefrontLayout } from './layouts/StorefrontLayout'
import { AdminLayout } from './layouts/AdminLayout'
import { RequireAdmin, RequireUser } from './components/auth/RouteGuards'
import Shop from './pages/Shop'
import CategoriesPage from './pages/CategoriesPage'
import About from './pages/About'
import Contact from './pages/Contact'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import OrderConfirmation from './pages/OrderConfirmation'
import Wishlist from './pages/Wishlist'
import Account from './pages/Account'
import Login from './pages/Login'
import ProductDetail from './pages/ProductDetail'
import NotFound from './pages/NotFound'
import AdminOverview from './pages/admin/AdminOverview'
import AdminOrders from './pages/admin/AdminOrders'
import AdminProducts from './pages/admin/AdminProducts'
import AdminCategories from './pages/admin/AdminCategories'
import AdminInventory from './pages/admin/AdminInventory'
import AdminCustomers from './pages/admin/AdminCustomers'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <StorefrontLayout />,
    children: [
      { index: true, element: <App /> },
      { path: 'shop', element: <Shop /> },
      { path: 'categories', element: <CategoriesPage /> },
      { path: 'about', element: <About /> },
      { path: 'contact', element: <Contact /> },
      { path: 'cart', element: <Cart /> },
      { path: 'checkout', element: <Checkout /> },
      { path: 'order-confirmation/:orderNumber', element: <OrderConfirmation /> },
      { path: 'wishlist', element: <Wishlist /> },
      { path: 'login', element: <Login /> },
      {
        path: 'account',
        element: (
          <RequireUser>
            <Account />
          </RequireUser>
        ),
      },
      { path: 'product/:id', element: <ProductDetail /> },
      { path: '*', element: <NotFound /> },
    ],
  },
  {
    path: '/admin',
    element: (
      <RequireAdmin>
        <AdminLayout />
      </RequireAdmin>
    ),
    children: [
      { index: true, element: <AdminOverview /> },
      { path: 'orders', element: <AdminOrders /> },
      { path: 'products', element: <AdminProducts /> },
      { path: 'categories', element: <AdminCategories /> },
      { path: 'inventory', element: <AdminInventory /> },
      { path: 'customers', element: <AdminCustomers /> },
    ],
  },
])
