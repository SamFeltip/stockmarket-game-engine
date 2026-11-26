import { test } from "node:test";
import assert from "node:assert/strict";
import { legalActions, type NpcObservation } from "../../stockmarket-shared/src/packages/game-contracts/src";
import { jane } from "../../stockmarket-shared/src/packages/npc-engine/src/personalities/jane";

void test("Jane opens a profitable issue when it helps her and skips it when the leader gains more", () => {
    const offer = { kind: "rights-issue", insightId: "rights", stockKey: 7 } as const;
    const input: NpcObservation = {
        selfId: "jane", period: 0, finalPeriod: 5, turn: 0, actionsRemaining: 3,
        prices: [{ stockKey: 7, value: 4 }],
        players: ["jane", "jamie", "luke", "ada"].map((id, index) => ({
            id, cash: 100_000, holdings: [{ stockKey: 7, quantity: index === 0 ? 2000 : index === 1 ? 60_000 : 0 }],
            ranking: index + 1, periodStartRanking: index + 1,
        })),
        ownInsights: [], catalog: [], events: [], settledPeriods: [],
        legalActions: [], remainingSeatOrder: ["jamie", "luke", "ada"], favouriteStockKey: 7,
        chanceOffers: [{ action: offer, amount: 3000 }],
    };
    const estimates = [{ stockKey: 7, change: 0, spread: 0, outcomes: [4] }];
    const withoutRivalHoldings = { ...input, players: input.players.map((seat) =>
        seat.id === "jamie" ? { ...seat, holdings: [{ stockKey: 7, quantity: 0 }] } : seat) };

    assert.deepEqual(jane({ ...input, legalActions: legalActions(input) }, estimates), { kind: "pass" });
    assert.deepEqual(jane({ ...withoutRivalHoldings, legalActions: legalActions(withoutRivalHoldings) }, estimates), offer);
});
