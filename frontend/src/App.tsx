import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/layout/AppLayout";
import { AccountPage } from "./features/auth/AccountPage";
import { OrdersPage } from "./features/orders/OrdersPage";
import { HomePage } from "./pages/HomePage";
import "./App.css";

function App() {
  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/cuenta" element={<AccountPage />} />
        <Route path="/pedidos" element={<OrdersPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppLayout>
  );
}

export default App;
