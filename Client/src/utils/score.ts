// Maps scores to their corresponding style classes.
export function getScoreClass(score: number): string {
    if (score >= 80) return "score-good";
    if (score >= 50) return "score-medium";
    return "score-poor";
}

export function getScoreBgClass(score: number): string {
    if (score >= 80) return "score-bg-good";
    if (score >= 50) return "score-bg-medium";
    return "score-bg-poor";
}
