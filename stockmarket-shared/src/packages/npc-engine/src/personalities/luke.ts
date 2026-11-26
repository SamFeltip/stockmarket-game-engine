import type { Action, NpcObservation } from "../../../game-contracts/src";
import type { Estimate } from "../estimate";
import { plan } from "../planning";

export function luke(observation: NpcObservation, estimates: readonly Estimate[]): Action
{
    const classic = !observation.pack || observation.pack === "classic";
    const lastTrade = observation.period === observation.finalPeriod && observation.actionsRemaining === 1;

    return plan(observation, estimates, {
        downsideWeight: 0.05, maximumAllocation: 1,
        firstPlaceWeight: classic && lastTrade ? 0.8 : 0,
        quarterLots: classic && lastTrade,
    });
}
