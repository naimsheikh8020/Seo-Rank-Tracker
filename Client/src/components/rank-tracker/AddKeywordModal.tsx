import type { FormEvent } from "react";
import { AlertCircle, Globe, Loader2, Search, Target, X } from "lucide-react";

interface AddKeywordModalProps {
    keyword: string;
    url: string;
    error: string;
    isSubmitting: boolean;
    onKeywordChange: (value: string) => void;
    onUrlChange: (value: string) => void;
    onClose: () => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export default function AddKeywordModal({
    keyword,
    url,
    error,
    isSubmitting,
    onKeywordChange,
    onUrlChange,
    onClose,
    onSubmit,
}: AddKeywordModalProps) {
    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-background border border-border rounded-2xl p-6 w-full max-w-md">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-bold text-foreground">
                        Track New Keyword
                    </h2>

                    <button
                        onClick={onClose}
                        className="text-muted-foreground hover:text-foreground"
                    >
                        <X size={20} />
                    </button>
                </div>

                {error && (
                    <div className="mb-4 px-4 py-3 rounded-xl severity-critical text-sm flex items-center gap-2">
                        <AlertCircle size={16} className="shrink-0" />
                        {error}
                    </div>
                )}

                <form onSubmit={onSubmit} className="space-y-4">
                    <div>
                        <label
                            htmlFor="modal-keyword"
                            className="block text-sm font-medium text-foreground mb-1.5"
                        >
                            Keyword
                        </label>

                        <div className="relative">
                            <Search
                                size={18}
                                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                            />

                            <input
                                id="modal-keyword"
                                type="text"
                                value={keyword}
                                onChange={(event) =>
                                    onKeywordChange(event.target.value)
                                }
                                placeholder='e.g., "best seo tools"'
                                required
                                className="w-full pl-11 pr-4 py-3 rounded-xl bg-muted border border-border text-foreground placeholder-muted-foreground outline-none focus:border-primary/50 transition-colors text-sm"
                            />
                        </div>
                    </div>

                    <div>
                        <label
                            htmlFor="modal-url"
                            className="block text-sm font-medium text-foreground mb-1.5"
                        >
                            Website URL
                        </label>

                        <div className="relative">
                            <Globe
                                size={18}
                                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                            />

                            <input
                                id="modal-url"
                                type="text"
                                value={url}
                                onChange={(event) =>
                                    onUrlChange(event.target.value)
                                }
                                placeholder="e.g., example.com"
                                required
                                className="w-full pl-11 pr-4 py-3 rounded-xl bg-muted border border-border text-foreground placeholder-muted-foreground outline-none focus:border-primary/50 transition-colors text-sm"
                            />
                        </div>
                    </div>

                    <div className="bg-primary/5 border border-primary/20 rounded-xl p-3 text-xs text-muted-foreground">
                        <p>
                            💡 We'll search Google for your keyword, find your
                            website's position (up to page 5), and track it
                            daily.
                        </p>
                    </div>

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full py-3 rounded-xl bg-primary font-semibold text-sm text-primary-foreground flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50"
                        style={{ color: "var(--background)" }}
                    >
                        {isSubmitting ? (
                            <Loader2 size={18} className="animate-spin" />
                        ) : (
                            <>
                                <Target size={18} />
                                Start Tracking
                            </>
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
}
