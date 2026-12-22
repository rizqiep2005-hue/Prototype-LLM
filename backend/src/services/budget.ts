export interface BudgetCheck {
    budget: number;
    total: number;
    withinBudget: boolean;
    remaining: number;
    shortfall: number;
}

export function checkBudget(total: number, budget : number): BudgetCheck{
    const withinBudget = total <= budget;
    const remaining = Math.max(0, budget - total);
    const shortfall = Math.max(0, total - budget);

    return {budget, total, withinBudget, remaining, shortfall}
}