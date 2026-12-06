
import { Link, useNavigate, useLocation } from "react-router-dom";
import { ChartNoAxesColumnIcon } from "lucide-react";
import { useState } from "react";
import axios from "axios";

import { useTheme } from "../../context/ThemeContext";
import useAuthStore from "../../stores/auth.store";
import useLogout from "../../hooks/auth/use-logout";

import NavbarDesktop from "./NavbarDesktop";
import NavbarMobile from "./NavbarMobile";
import useActiveSection from "./useActiveSection";

export default function Navbar() {
    const user = useAuthStore((state) => state.user);
    const { theme, setTheme } = useTheme();

    const navigate = useNavigate();
    const location = useLocation();

    const [mobileOpen, setMobileOpen] = useState(false);
    const [logoutError, setLogoutError] = useState("");

    const activeSection = useActiveSection(location.pathname);

    const logoutMutation = useLogout();
    const isLoggingOut = logoutMutation.isPending;

    const handleLogout = async () => {
        if (isLoggingOut) return;

        setLogoutError("");

        try {
            await logoutMutation.mutateAsync();

            setMobileOpen(false);
            navigate("/login", { replace: true });
        } catch (error) {
            if (axios.isAxiosError(error)) {
                setLogoutError(
                    error.response?.data?.message ||
                    "Unable to logout. Please try again."
                );
            } else {
                setLogoutError("Something went wrong. Please try again.");
            }
        }
    };

    const handleToggleTheme = () => {
        setTheme(theme === "dark" ? "light" : "dark");
    };

    return (
        <nav className="fixed top-0 w-full bg-background/70 backdrop-blur-lg z-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6">
                <div className="flex items-center justify-between h-16">

                    {/* Logo */}
                    <Link to="/" className="flex items-center gap-2 group">
                        <ChartNoAxesColumnIcon />
                        <span className="text-xl tracking-tight text-foreground">
                            Rank Pilot
                        </span>
                    </Link>

                    <NavbarDesktop
                        user={user}
                        pathname={location.pathname}
                        activeSection={activeSection}
                        theme={theme}
                        isLoggingOut={isLoggingOut}
                        onToggleTheme={handleToggleTheme}
                        onLogout={handleLogout}
                    />

                    <NavbarMobile
                        user={user}
                        pathname={location.pathname}
                        activeSection={activeSection}
                        theme={theme}
                        isLoggingOut={isLoggingOut}
                        mobileOpen={mobileOpen}
                        onToggleTheme={handleToggleTheme}
                        onToggleMenu={() => setMobileOpen((prev) => !prev)}
                        onCloseMenu={() => setMobileOpen(false)}
                        onLogout={handleLogout}
                    />
                </div>
            </div>

            {logoutError && (
                <div className="max-w-7xl mx-auto px-4 sm:px-6">
                    <p className="text-sm text-red-500 py-2" role="alert">
                        {logoutError}
                    </p>
                </div>
            )}
        </nav>
    );
}
