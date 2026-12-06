
import { useEffect, useState } from "react";

export default function useActiveSection(pathname: string) {
    const [activeSection, setActiveSection] = useState("hero");

    useEffect(() => {
        if (pathname !== "/") return;

        const sections = ["hero", "how-it-works", "pricing"];

        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter((entry) => entry.isIntersecting)
                    .sort(
                        (a, b) =>
                            b.intersectionRatio - a.intersectionRatio
                    );

                if (visible.length > 0) {
                    setActiveSection(visible[0].target.id);
                }
            },
            {
                rootMargin: "-80px 0px -40% 0px",
                threshold: [0, 0.25, 0.5, 0.75, 1],
            }
        );

        sections.forEach((id) => {
            const element = document.getElementById(id);

            if (element) observer.observe(element);
        });

        return () => observer.disconnect();
    }, [pathname]);

    return activeSection;
}
