// Displays the loading and processing states.
export default function ReportLoading({ isProcessing }: { isProcessing: boolean }) {
    return (
        <div className="min-h-screen bg-background flex items-center justify-center">
            <div className="text-center">
                <div className="size-7 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                <p className="text-muted-foreground text-sm">
                    {isProcessing ? "Analyzing your website..." : "Loading report..."}
                </p>
                {isProcessing && (
                    <p className="text-xs text-muted-foreground/70 mt-1">This can take up to a minute.</p>
                )}
            </div>
        </div>
    );
}
