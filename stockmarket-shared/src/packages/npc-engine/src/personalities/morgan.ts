import type { NpcMemory, NpcObservation } from "../../../game-contracts/src";
import type { Estimate } from "../estimate";
import { behaviour } from "../memory";

export function morganEstimates(
    observation: NpcObservation,
    estimates: readonly Estimate[],
    memory: NpcMemory,
): Estimate[]
{
    return estimates.map((item) => ({
        ...item,
        change: item.change * 0.8 + 0.2 * behaviour(observation, memory, item.stockKey, true),
    }));
}
