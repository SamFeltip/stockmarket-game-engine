import type { Decision, NpcMemory, NpcObservation, NpcProfile, PersonalityId } from "../../game-contracts/src";
import { estimate } from "./estimate";
import { updateMemory } from "./memory";
import { random } from "./random";
import { towardTargets } from "./targets";
import { frankie } from "./personalities/frankie";
import { ada } from "./personalities/ada";
import { casey } from "./personalities/casey";
import { felix } from "./personalities/felix";
import { morganEstimates } from "./personalities/morgan";
import { sophie } from "./personalities/sophie";
import { jamie } from "./personalities/jamie";
import { luke } from "./personalities/luke";
import { jane } from "./personalities/jane";
import { chooseChance } from "./chance";
import { plan } from "./planning";
import { franticTrade } from "./frantic";
export { roster } from "./roster";

export { emptyMemory } from "./memory";

export { isLegalProposal } from "./candidates";

export { engineVersion } from "./limits";

const sampledForecasts = new Set<PersonalityId>(["felix", "morgan", "sophie", "jamie", "luke", "jane"]);

export function decide(
    observation: NpcObservation,
    profile: NpcProfile,
    saved: NpcMemory,
    seed: string,
): Decision
{
    const memory = updateMemory(observation, saved);
    const next = random(`${seed}:decisions`);
    const estimates = estimate(observation, sampledForecasts.has(profile.personality), seed);
    const finish = (action: Decision["action"], reason: Decision["reason"]): Decision => ({
        action,
        nextMemory: memory,
        reason: action.kind === "pass" ? "retain-cash" : reason,
    });

    if (profile.personality === "jane")
    {
        const forecast = observation.pack === "frantic" ? estimates : morganEstimates(observation, estimates, memory);
        const action = jane(observation, forecast);

        return finish(action, "insightId" in action ? "cards" : "plan");
    }

    const chance = chooseChance(observation);
    if (chance)
    {
        return finish(chance, "cards");
    }

    if (profile.personality === "sophie")
    {
        return finish(sophie(observation, morganEstimates(observation, estimates, memory)), "targets");
    }

    if (profile.personality === "jamie")
    {
        return finish(jamie(observation, morganEstimates(observation, estimates, memory)), "plan");
    }

    if (profile.personality === "luke")
    {
        return finish(luke(observation, morganEstimates(observation, estimates, memory)), "plan");
    }

    if (observation.pack === "frantic")
    {
        const trade = franticTrade(observation, estimates);
        if (trade)
        {
            return finish(trade, "cards");
        }
    }

    switch (profile.personality)
    {
        case "frankie": {
            const preference = frankie(observation);

            return finish(towardTargets(observation, estimates, preference), preference.reason);
        }
        case "ada": {
            return finish(towardTargets(observation, estimates, ada(observation, estimates)), "cards");
        }
        case "casey": {
            return finish(towardTargets(observation, estimates, casey(observation, estimates, memory)), "copy");
        }
        case "felix": {
            return felix(observation, estimates, memory, next);
        }
        case "morgan": {
            return finish(plan(observation, morganEstimates(observation, estimates, memory)), "plan");
        }
    }
}
