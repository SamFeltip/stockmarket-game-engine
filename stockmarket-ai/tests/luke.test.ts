import { test } from "node:test";
import assert from "node:assert/strict";
import { legalActions, type NpcObservation } from "../../stockmarket-shared/src/packages/game-contracts/src";
import { jamie } from "../../stockmarket-shared/src/packages/npc-engine/src/personalities/jamie";
import { luke } from "../../stockmarket-shared/src/packages/npc-engine/src/personalities/luke";
import { GameEnvironment, emptyMemory, npcAction, type NpcMemory } from "../src/index";

void test("Luke protects a Classic lead on the last trade and uses Jamie's policy in other packs", () => {
    const input: NpcObservation = {
        selfId: "luke", period: 5, finalPeriod: 5, turn: 8, actionsRemaining: 1,
        prices: [{ stockKey: 7, value: 2 }],
        players: ["luke", "jamie", "sophie", "ada"].map((id, index) => ({
            id, cash: 60_000 - index * 5_000, holdings: [{ stockKey: 7, quantity: 0 }],
            ranking: index + 1, periodStartRanking: index + 1,
        })),
        ownInsights: [], catalog: [], events: [], settledPeriods: [],
        legalActions: [], remainingSeatOrder: ["jamie", "sophie", "ada"], favouriteStockKey: 7,
    };
    const observation = { ...input, legalActions: legalActions(input) };
    const estimates = [{ stockKey: 7, change: 0.5, spread: 2.5, outcomes: [0, 5] }];

    assert.equal(jamie(observation, estimates).kind, "buy");
    assert.deepEqual(luke(observation, estimates), { kind: "pass" });
    for (const pack of ["frantic", "tech"] as const) {
        const otherPack = { ...observation, pack };
        assert.deepEqual(luke(otherPack, estimates), jamie(otherPack, estimates));
    }
});

for (const pack of ["frantic", "tech"] as const) {
    void test(`plays a full four-seat ${pack} game with Luke and existing NPCs`, async () => {
        const environment = await GameEnvironment.create({ seed: 81000, players: 4, periods: 6, pack });
        let result = await environment.current();
        const profiles = ["luke", "jamie", "ada", "felix"] as const;
        const memories = new Map<string, NpcMemory>();
        let turns = 0;
        while (result.decision) {
            const view = result.decision;
            const index = view.observation.players.findIndex(({ id }) => id === view.playerId);
            const selected = npcAction(view, { personality: profiles[index], difficulty: "hard" },
                memories.get(view.playerId) ?? emptyMemory(), view.token);
            memories.set(view.playerId, selected.nextMemory);
            result = await environment.step(selected.action, view.token);
            assert.ok(++turns < 300);
        }
        assert.equal(result.finished, true);
        assert.equal(Object.values(result.rewards).length, 4);
        assert.ok(Object.values(result.rewards).every(Number.isFinite));
    });
}
