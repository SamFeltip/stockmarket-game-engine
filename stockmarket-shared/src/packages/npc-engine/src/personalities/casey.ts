import type { NpcMemory, NpcObservation } from "../../../game-contracts/src";
import type { Estimate } from "../estimate";
import { netTrades } from "../memory";
import { allocation, wealth } from "../targets";
import type { Preference } from "../targets";

export function casey(observation: NpcObservation, estimates: readonly Estimate[], memory: NpcMemory): Preference
{
    const leader = memory.leaderId ?? "";
    const signals = estimates.map((item) => ({
        ...item,
        change: item.change < 0 ? item.change : Math.sign(netTrades(observation, leader, item.stockKey)),
    }));

    const targets = allocation(observation, signals, 0.4, 0.8, 3);
    const self = observation.players.find((seat) => seat.id === observation.selfId)!;
    for (const holding of self.holdings)
    {
        const net = netTrades(observation, leader, holding.stockKey);
        const signal = estimates.find((item) => item.stockKey === holding.stockKey)?.change ?? 0;
        if (net === 0 || (net < 0 && signal > 0))
        {
            const price = observation.prices.find((item) => item.stockKey === holding.stockKey)?.value ?? 0;

            targets.set(holding.stockKey, Math.min(0.4, (holding.quantity * price) / Math.max(1, wealth(observation))));
        }
    }

    return { targets, reason: "copy", minCashFraction: 0.2 };
}
