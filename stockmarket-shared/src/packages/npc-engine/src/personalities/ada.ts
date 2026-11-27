import type { NpcObservation } from "../../../game-contracts/src";
import type { Estimate } from "../estimate";
import { allocation } from "../targets";
import type { Preference } from "../targets";

export function ada(observation: NpcObservation, estimates: readonly Estimate[]): Preference
{
    return { targets: allocation(observation, estimates, 0.4, 0.8), reason: "cards", urgentSales: true };
}
