import type { NpcMemory, NpcProfile, ReasonCode } from "../../stockmarket-shared/src/packages/game-contracts/src";
import { chooseNpcAction } from "../../stockmarket-shared/src/packages/npc-engine/src/runtime";
import { targetedSuspensionChoice } from "../../stockmarket-shared/src/packages/npc-engine/src/chance";
import type { AgentDecision, EnvironmentAction } from "./environment";

/** Optional existing-NPC baseline. Training code can supply any policy instead. */
export function npcAction(decision: AgentDecision, profile: NpcProfile, memory: NpcMemory, seed: string): {
    action: EnvironmentAction; nextMemory: NpcMemory; reason?: ReasonCode;
} {
    if (decision.phase === "trading") {
        const result = chooseNpcAction(decision, profile, memory, seed);
        return { action: result.action, nextMemory: result.nextMemory, reason: result.reason };
    }
    const self = decision.observation.players.find((player) => player.id === decision.playerId)!;
    if (decision.phase === "rights") {
        const price = decision.marketPrice ?? decision.observation.prices.find((item) => item.stockKey === decision.stockKey)!.value;
        return chooseNpcAction({ phase: "rights", price, maximum: decision.maximum,
            cash: self.cash, available: decision.available, issuePrice: decision.unitPrice }, profile, memory, seed);
    }
    const { selfId, players, prices, period, finalPeriod, pack } = decision.observation;
    const standings = { selfId, players: players.map((player) =>
        ({ ...player, cash: decision.settledCash?.[player.id] ?? player.cash })) };
    const suspended = prices.filter(({ stockKey }) => !decision.choices.includes(stockKey)).map(({ stockKey }) => stockKey);
    if (decision.phase === "suspension" && pack === "frantic") {
        const choice = period < finalPeriod ? targetedSuspensionChoice({
            ...standings, personality: profile.personality, opening: decision.opening ?? prices,
            settled: decision.settledPrices, suspended, targeted: decision.targeted,
        }) : undefined;
        return { action: { kind: "suspend", stockKey: choice?.stockKey, playerIds: choice?.playerIds }, nextMemory: memory };
    }
    return chooseNpcAction({ phase: decision.phase, holdings: self.holdings, standings,
        opening: prices, settled: decision.settledPrices, suspended }, profile, memory, seed);
}
