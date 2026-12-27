import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/layout/AppLayout";
import { RutaAdmin } from "./components/RutaAdmin";
import { AccountPage } from "./features/auth/AccountPage";
import { OrdersPage } from "./features/orders/OrdersPage";
import { AdminProductosPage } from "./pages/AdminProductosPage";
import { AdminPedidosPage } from "./pages/AdminPedidosPage";
import { CarritoPage } from "./pages/CarritoPage";
import { CatalogoPage } from "./pages/CatalogoPage";
import { CheckoutPage } from "./pages/CheckoutPage";
import { SeguimientoPage } from "./pages/SeguimientoPage";
import "./App.css";
import { EstadoError } from "./components/ui/EstadoError";
import { Component, type ErrorInfo, type ReactNode } from "react";

class ErrorBoundary extends Component<
  { children: ReactNode },
  { error: unknown }
> {
  state = { error: null as unknown };
  static getDerivedStateFromError(error: unknown) {
    return { error };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    void error;
    void info;
  }
  render() {
    if (this.state.error) {
      return (
        <EstadoError
          error={this.state.error}
          onReintentar={() => window.location.reload()}
        />
      );
    }
    return this.props.children;
  }
}

function RutaError() {
  return (
    <EstadoError
      error={{}}
      onReintentar={() => window.location.reload()}
    />
  );
}

function App() {
  return (
    <ErrorBoundary>
      <AppLayout>
        <Routes>
        <Route path="/" element={<CatalogoPage />} errorElement={<RutaError />} />
        <Route path="/cuenta" element={<AccountPage />} errorElement={<RutaError />} />
        <Route path="/pedidos" element={<OrdersPage />} errorElement={<RutaError />} />
        <Route path="/carrito" element={<CarritoPage />} errorElement={<RutaError />} />
        <Route path="/checkout" element={<CheckoutPage />} errorElement={<RutaError />} />
        <Route path="/seguimiento" element={<SeguimientoPage />} errorElement={<RutaError />} />
        <Route
          path="/admin"
          element={
            <RutaAdmin>
              <AdminProductosPage />
            </RutaAdmin>
          }
          errorElement={<RutaError />}
        />
        <Route
          path="/admin/pedidos"
          element={
            <RutaAdmin>
              <AdminPedidosPage />
            </RutaAdmin>
          }
          errorElement={<RutaError />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppLayout>
    </ErrorBoundary>
  );
}

export default App;
