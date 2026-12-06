
import { Link } from "react-router-dom";
import {
    Menu,
    X,
    LogOut,
    Sun,
    Moon,
    Loader2,
    BarChart3,
    Search,
    Target,
    History,
} from "lucide-react";

import type { User } from "../../types/auth.types";

interface Props {
    user: User | null;
    pathname: string;
    activeSection: string;
    theme: string;
    isLoggingOut: boolean;
    mobileOpen: boolean;
    onToggleTheme: () => void;
    onToggleMenu: () => void;
    onCloseMenu: () => void;
    onLogout: () => void;
}

const navLinks = [
    { path: "/dashboard", label: "Dashboard", icon: <BarChart3 size={18} /> },
    { path: "/analyze", label: "Analyze", icon: <Search size={18} /> },
    { path: "/rank-tracker", label: "Rank Tracker", icon: <Target size={18} /> },
    { path: "/history", label: "History", icon: <History size={18} /> },
];

const guestLinks = [
    { path: "/#hero", label: "Home", section: "hero" },
    { path: "/#how-it-works", label: "How It Works", section: "how-it-works" },
    { path: "/#pricing", label: "Pricing", section: "pricing" },
];

export default function NavbarMobile({
    user,
    pathname,
    activeSection,
    theme,
    isLoggingOut,
    mobileOpen,
    onToggleTheme,
    onToggleMenu,
    onCloseMenu,
    onLogout,
}: Props) {
    return (
        <div className="flex items-center gap-2 md:hidden">
            <button
                onClick={onToggleTheme}
                className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-full transition-colors"
                aria-label="Toggle theme"
            >
                {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <button
                className="text-muted-foreground hover:text-foreground p-2"
                onClick={onToggleMenu}
                aria-label="Toggle mobile menu"
            >
                {mobileOpen ? <X size={24} /> : <Menu size={24} />}
            </button>

            {mobileOpen && (
                <div className="absolute top-16 left-0 w-full md:hidden border-b border-border bg-background origin-top">
                    <div className="px-4 py-3 space-y-1">
                        {user ? (
                            <>
                                <div className="flex items-center gap-3 px-3 py-3 mb-2 bg-muted rounded-lg">
                                    <div
                                        className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-sm font-bold"
                                        style={{ color: "var(--background)" }}
                                    >
                                        {user.name.charAt(0).toUpperCase()}
                                    </div>

                                    <div>
                                        <div className="text-sm font-semibold text-foreground">
                                            {user.name}
                                        </div>

                                        <div className="text-xs text-muted-foreground">
                                            {user.email}
                                        </div>

                                        <div className="text-xs text-accent uppercase">
                                            {user.plan}
                                        </div>
                                    </div>
                                </div>

                                <div className="py-2 space-y-1">
                                    {navLinks.map((link) => (
                                        <Link
                                            key={link.path}
                                            to={link.path}
                                            onClick={onCloseMenu}
                                            className={`flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-all ${
                                                pathname === link.path
                                                    ? "bg-accent/10 text-accent"
                                                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                                            }`}
                                        >
                                            {link.icon}
                                            {link.label}
                                        </Link>
                                    ))}
                                </div>

                                <button
                                    onClick={onLogout}
                                    disabled={isLoggingOut}
                                    className="flex items-center gap-3 px-3 py-3 rounded-lg text-sm text-danger hover:bg-danger/10 w-full mt-2 disabled:opacity-50"
                                >
                                    {isLoggingOut ? (
                                        <Loader2 size={18} className="animate-spin" />
                                    ) : (
                                        <LogOut size={18} />
                                    )}

                                    {isLoggingOut ? "Logging out..." : "Logout"}
                                </button>
                            </>
                        ) : (
                            <>
                                <div className="py-2 space-y-1">
                                    {guestLinks.map((link) => (
                                        <a
                                            key={link.section}
                                            href={link.path}
                                            onClick={onCloseMenu}
                                            className={`block px-3 py-3 text-sm rounded-lg ${
                                                pathname === "/" && activeSection === link.section
                                                    ? "bg-accent/5 text-accent font-medium"
                                                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                                            }`}
                                        >
                                            {link.label}
                                        </a>
                                    ))}
                                </div>

                                <div className="py-2 space-y-2 border-t border-border">
                                    <Link
                                        to="/login"
                                        onClick={onCloseMenu}
                                        className="block px-3 py-3 text-sm font-medium text-foreground text-center rounded-lg hover:bg-muted"
                                    >
                                        Log In
                                    </Link>

                                    <Link
                                        to="/register"
                                        onClick={onCloseMenu}
                                        className="block px-3 py-3 text-sm font-semibold text-center rounded-lg bg-primary"
                                        style={{ color: "var(--background)" }}
                                    >
                                        Get Started
                                    </Link>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
