
import { Link } from "react-router-dom";
import {
    Search,
    BarChart3,
    History,
    LogOut,
    Target,
    Sun,
    Moon,
    Loader2,
} from "lucide-react";

import type { User } from "../../types/auth.types";

interface Props {
    user: User | null;
    pathname: string;
    activeSection: string;
    theme: string;
    isLoggingOut: boolean;
    onToggleTheme: () => void;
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

export default function NavbarDesktop({
    user,
    pathname,
    activeSection,
    theme,
    isLoggingOut,
    onToggleTheme,
    onLogout,
}: Props) {
    return (
        <>
            {user ? (
                <div className="hidden md:flex items-center gap-1">
                    {navLinks.map((link) => (
                        <Link
                            key={link.path}
                            to={link.path}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-all ${
                                pathname === link.path
                                    ? "bg-accent/5 text-accent font-medium"
                                    : "text-muted-foreground hover:text-foreground hover:bg-muted/80"
                            }`}
                        >
                            {link.icon}
                            {link.label}
                        </Link>
                    ))}
                </div>
            ) : (
                <div className="hidden md:flex items-center gap-1">
                    {guestLinks.map((link) => (
                        <a
                            key={link.section}
                            href={link.path}
                            className={`px-4 py-2 rounded-lg text-sm transition-all ${
                                pathname === "/" && activeSection === link.section
                                    ? "bg-accent/5 text-accent font-medium"
                                    : "text-muted-foreground hover:text-foreground hover:bg-muted/80"
                            }`}
                        >
                            {link.label}
                        </a>
                    ))}
                </div>
            )}

            <div className="hidden md:flex items-center gap-3">
                <button
                    onClick={onToggleTheme}
                    className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-full transition-colors flex items-center justify-center"
                    aria-label="Toggle theme"
                >
                    {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
                </button>

                {user ? (
                    <>
                        <div className="flex items-center gap-2 px-2 py-1.5 rounded-full border border-border bg-card text-sm">
                            <div
                                className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-xs font-bold"
                                style={{ color: "var(--background)" }}
                            >
                                {user.name.charAt(0).toUpperCase()}
                            </div>

                            <span className="text-foreground font-medium">
                                {user.name}
                            </span>

                            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium uppercase bg-accent/10 border border-accent/15 text-accent">
                                {user.plan}
                            </span>
                        </div>

                        <button
                            onClick={onLogout}
                            disabled={isLoggingOut}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-all disabled:opacity-50"
                        >
                            {isLoggingOut ? (
                                <Loader2 size={16} className="animate-spin" />
                            ) : (
                                <LogOut size={16} />
                            )}

                            {isLoggingOut ? "Logging out..." : "Logout"}
                        </button>
                    </>
                ) : (
                    <>
                        <Link
                            to="/login"
                            className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                        >
                            Log In
                        </Link>

                        <Link
                            to="/register"
                            className="px-5 py-2 rounded-full bg-primary text-sm transition-opacity"
                            style={{ color: "var(--background)" }}
                        >
                            Get Started
                        </Link>
                    </>
                )}
            </div>
        </>
    );
}
