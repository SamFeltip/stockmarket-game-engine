import type { NpcObservation } from "../../../game-contracts/src";
import type { Preference } from "../targets";

export function frankie(observation: NpcObservation): Preference
{
    const favourite = observation.favouriteStockKey;

    return { targets: new Map([[favourite, 0.85]]), neverSell: favourite, reason: "loyalty" };
}
