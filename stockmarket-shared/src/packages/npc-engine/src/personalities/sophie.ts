import type { Action, NpcObservation } from "../../../game-contracts/src";
import type { Estimate } from "../estimate";

export function sophie(observation: NpcObservation, estimates: readonly Estimate[]): Action
{
    const prices = new Map(observation.prices.map(({ stockKey, value }) => [stockKey, value]));
    const scores = new Map(estimates.map(({ stockKey, change, outcomes }) =>
    {
        const price = prices.get(stockKey)!;
        const mean = outcomes.reduce((sum, value) => sum + value, 0) / outcomes.length;
        // Keep the sampled downside while letting Morgan's credibility signal adjust the centre.
        const downside = Math.sqrt(outcomes.reduce((sum, value) =>
            sum + Math.min(0, value - mean + change) ** 2, 0) / outcomes.length);

        return [stockKey, (change - 3 * downside) / price];
    }));

    let best: Action = { kind: "pass" };
    let bestScore = -Infinity;
    let bestCost = 0;
    for (const action of observation.legalActions)
    {
        if (action.kind !== "buy")
        {
            continue;
        }

        const score = scores.get(action.stockKey)!;
        const cost = action.quantity * prices.get(action.stockKey)!;
        if (score > bestScore || (score === bestScore && cost > bestCost))
        {
            best = action;
            bestScore = score;
            bestCost = cost;
        }
    }

    return best;
}
