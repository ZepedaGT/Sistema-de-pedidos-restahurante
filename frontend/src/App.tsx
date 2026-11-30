import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/layout/AppLayout";
import { RutaAdmin } from "./components/RutaAdmin";
import { RutaProtegida } from "./components/RutaProtegida";
import { AccountPage } from "./features/auth/AccountPage";
import { OrdersPage } from "./features/orders/OrdersPage";
import { AdminProductosPage } from "./pages/AdminProductosPage";
import { AdminPedidosPage } from "./pages/AdminPedidosPage";
import { CarritoPage } from "./pages/CarritoPage";
import { CatalogoPage } from "./pages/CatalogoPage";
import { CheckoutPage } from "./pages/CheckoutPage";
import "./App.css";

function App() {
  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<CatalogoPage />} />
        <Route path="/cuenta" element={<AccountPage />} />
        <Route path="/pedidos" element={<OrdersPage />} />
        <Route path="/carrito" element={<CarritoPage />} />
        <Route
          path="/checkout"
          element={
            <RutaProtegida>
              <CheckoutPage />
            </RutaProtegida>
          }
        />
        <Route
          path="/admin"
          element={
            <RutaAdmin>
              <AdminProductosPage />
            </RutaAdmin>
          }
        />
        <Route
          path="/admin/pedidos"
          element={
            <RutaAdmin>
              <AdminPedidosPage />
            </RutaAdmin>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppLayout>
  );
}

export default App;
