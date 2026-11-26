import type { Action, NpcObservation } from "../../../game-contracts/src";
import type { Estimate } from "../estimate";
import { plan } from "../planning";

export function jamie(observation: NpcObservation, estimates: readonly Estimate[]): Action
{
    return plan(observation, estimates, { downsideWeight: 0.05, maximumAllocation: 1 });
}
