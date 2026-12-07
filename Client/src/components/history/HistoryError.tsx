import { AlertCircle } from "lucide-react";

// Displays a history loading error.
export default function HistoryError({ message }: { message?: string }) {
    return (
        <div className="glass rounded-2xl p-12 text-center">
            <AlertCircle size={48} className="mx-auto text-danger mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">Couldn't load history</h3>
            <p className="text-sm text-muted-foreground">
                {message || "Please try again."}
            </p>
        </div>
    );
}
