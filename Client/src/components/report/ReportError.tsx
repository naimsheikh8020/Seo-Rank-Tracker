import { AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";

// Displays an unavailable report message.
export default function ReportError({ message }: { message: string }) {
    return (
        <div className="min-h-screen bg-background flex items-center justify-center">
            <div className="text-center bg-card border border-border rounded-2xl p-10">
                <AlertCircle size={48} className="mx-auto text-danger mb-4" />
                <h2 className="text-xl font-bold text-foreground mb-2">Report Not Found</h2>
                <p className="text-muted-foreground text-sm mb-6">{message}</p>
                <Link
                    to="/dashboard"
                    className="bg-primary px-5 py-2.5 rounded-xl text-sm font-semibold text-primary-foreground inline-block"
                    style={{ color: "var(--background)" }}
                >
                    Back to Dashboard
                </Link>
            </div>
        </div>
    );
}
