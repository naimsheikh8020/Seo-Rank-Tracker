import { Routes, Route, useLocation } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Analyze from "./pages/Analyze";
import Report from "./pages/Report";
import History from "./pages/History";
import RankTracker from "./pages/RankTracker";
import RankDetail from "./pages/RankDetail";
import PaymentResult from "./pages/PaymentResult";
import { Toaster } from "react-hot-toast";
import Navbar from "./components/Navbar/Navbar";
import GuestRoute from "./components/GuestRoute";
import useAuth from "./hooks/auth/use-auth";
import Pricing from "./components/home/Pricing";

export default function App() {
    const location = useLocation();

    const hideNavbar = ["/login", "/register"].includes(location.pathname);
    useAuth();

    return (
        <>
            <Toaster />
            {!hideNavbar && <Navbar />}
            <Routes>
                <Route path="/" element={<Home />} />

                <Route element={<GuestRoute />}>
                    <Route path="/login" element={<Login state="login" />} />
                    <Route path="/register" element={<Login state="register" />} />
                </Route>

                <Route element={<ProtectedRoute />}>
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/analyze" element={<Analyze />} />
                    <Route path="/report/:id" element={<Report />} />
                    <Route path="/history" element={<History />} />
                    <Route path="/rank-tracker" element={<RankTracker />} />
                    <Route path="/rank/:id" element={<RankDetail />} />
                    <Route path="/pricing" element={<Pricing />} />
                </Route>

                {/* Payment result pages — PUBLIC (SSLCommerz redirects here) */}
                <Route path="/payment/success" element={<PaymentResult />} />
                <Route path="/payment/fail" element={<PaymentResult />} />
                <Route path="/payment/cancel" element={<PaymentResult />} />
                <Route path="/payment/pending" element={<PaymentResult />} />
            </Routes>
        </>
    );
}