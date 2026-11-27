import type { Decision, NpcMemory, NpcObservation } from "../../../game-contracts/src";
import type { Estimate } from "../estimate";
import { smallTrade } from "../candidates";
import { allocation, towardTargets, wealth } from "../targets";
export function felix(
    observation: NpcObservation,
    estimates: readonly Estimate[],
    memory: NpcMemory,
    next: () => number,
): Decision
{
    const bait = memory.bait?.period === observation.period ? memory.bait : undefined;
    if (bait)
    {
        const action = smallTrade(observation, "sell", bait.stockKey, bait.quantity);

        return { action, nextMemory: { ...memory, bait: undefined }, reason: "unwind" };
    }

    const self = observation.players.find((seat) => seat.id === observation.selfId)!;
    const urgent = self.holdings.filter(
        (holding) =>
            holding.quantity > 0
            && (estimates.find((item) => item.stockKey === holding.stockKey)?.change ?? 0) < 0,
    ).length;
    const susceptible = memory.followers.some(
        (item) => item.responses >= 2 && observation.remainingSeatOrder.includes(item.playerId),
    );
    if (observation.actionsRemaining === 3 && observation.period !== observation.finalPeriod && urgent === 0 && susceptible)
    {
        const total = wealth(observation);
        const budget = total * 0.03;
        const choices = estimates
            .filter((item) => item.change < 0)
            .map((item) => smallTrade(observation, "buy", item.stockKey, 1000))
            .filter((action) =>
            {
                if (action.kind !== "buy")
                {
                    return false;
                }

                const cost
                    = action.quantity
                      * observation.prices.find((price) => price.stockKey === action.stockKey)!.value;

                return cost <= budget && self.cash - cost >= total * 0.1;
            });
        const action = choices[Math.floor(next() * choices.length)];
        if (action?.kind === "buy")
        {
            return {
                action,
                nextMemory: {
                    ...memory,
                    bait: {
                        period: observation.period,
                        turn: observation.turn,
                        stockKey: action.stockKey,
                        quantity: action.quantity,
                    },
                },
                reason: "bluff",
            };
        }
    }

    const action = towardTargets(observation, estimates, {
        targets: allocation(observation, estimates, 0.5, 0.9, 2),
        reason: "cards",
        urgentSales: true,
        risk: 0.12,
    });

    return { action, nextMemory: memory, reason: action.kind === "pass" ? "retain-cash" : "cards" };
}
