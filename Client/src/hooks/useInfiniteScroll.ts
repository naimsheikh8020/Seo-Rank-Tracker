import { useCallback, useEffect, useRef } from "react";

// Observes a sentinel and requests the next page when it enters view.
export function useInfiniteScroll({
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
}: {
    hasNextPage: boolean | undefined;
    isFetchingNextPage: boolean;
    fetchNextPage: () => unknown;
}) {
    const ref = useRef<HTMLDivElement | null>(null);

    const handleObserver = useCallback(
        (entries: IntersectionObserverEntry[]) => {
            const target = entries[0];
            if (target.isIntersecting && hasNextPage && !isFetchingNextPage) {
                fetchNextPage();
            }
        },
        [hasNextPage, isFetchingNextPage, fetchNextPage]
    );

    useEffect(() => {
        const node = ref.current;
        if (!node) return;

        const observer = new IntersectionObserver(handleObserver, {
            rootMargin: "200px",
        });
        observer.observe(node);

        return () => observer.disconnect();
    }, [handleObserver]);

    return ref;
}
