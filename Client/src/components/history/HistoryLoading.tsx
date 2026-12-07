// Displays the initial history loading spinner.
export default function HistoryLoading() {
    return (
        <div className="flex items-center justify-center py-30">
            <div className="size-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
    );
}
