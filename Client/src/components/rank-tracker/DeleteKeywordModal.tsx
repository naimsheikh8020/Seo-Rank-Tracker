import { Loader2, Trash2, X } from "lucide-react";

interface DeleteKeywordModalProps {
    isDeleting: boolean;
    onClose: () => void;
    onConfirm: () => void;
}

export default function DeleteKeywordModal({
    isDeleting,
    onClose,
    onConfirm,
}: DeleteKeywordModalProps) {
    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-background border border-border rounded-2xl p-6 w-full max-w-sm">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-bold text-foreground">
                        Delete Keyword?
                    </h2>

                    <button
                        onClick={onClose}
                        disabled={isDeleting}
                        className="text-muted-foreground hover:text-foreground disabled:opacity-50"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="mb-6">
                    <div className="size-12 rounded-xl bg-danger/10 flex items-center justify-center mb-3">
                        <Trash2 size={22} className="text-danger" />
                    </div>

                    <p className="text-sm text-muted-foreground">
                        Are you sure you want to delete this keyword tracking?
                        This action cannot be undone.
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        onClick={onClose}
                        disabled={isDeleting}
                        className="flex-1 py-2.5 rounded-xl border border-border text-sm font-medium text-foreground hover:bg-muted transition-all disabled:opacity-50"
                    >
                        Cancel
                    </button>

                    <button
                        onClick={onConfirm}
                        disabled={isDeleting}
                        className="flex-1 py-2.5 rounded-xl bg-danger text-white text-sm font-semibold hover:opacity-90 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                        {isDeleting ? (
                            <Loader2 size={16} className="animate-spin" />
                        ) : (
                            <Trash2 size={16} />
                        )}
                        Delete
                    </button>
                </div>
            </div>
        </div>
    );
}
