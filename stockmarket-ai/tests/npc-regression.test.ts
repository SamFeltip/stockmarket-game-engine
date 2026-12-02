import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { GameEnvironment, npcAction, emptyMemory } from "../src/index";
import type { NpcMemory } from "../src/index";

// Hash the contents of every private decision view, action, returned memory and reason, plus final rewards.
// Normalize database IDs and object key order so setup inserts and object construction order do not affect the comparison.
const baselines = [
    { seed: 42, players: 6, periods: 6, pack: "classic", offset: 0, steps: 126, hash: "06bd5b8379808597bd55747572b6e7c3419527701c8fb6f3e0f816563602ce43" },
    { seed: 718, players: 6, periods: 10, pack: "classic", offset: 3, steps: 208, hash: "8b108e3c179967a771f73c5813edc1ff9adb62af670a02685703f36328cb81ac" },
    { seed: 31, players: 6, periods: 6, pack: "frantic", offset: 0, steps: 179, hash: "55514ee00dbb2ee0b3cf17da408129e3546c934728c2048c252fe6df293bdeb9" },
    { seed: 34, players: 6, periods: 7, pack: "frantic", offset: 3, steps: 193, hash: "4dabff0d428aea36e5973c97dbfb02fb07b723cc15b22354c2dbab644497fbcb" },
    { seed: 72, players: 6, periods: 6, pack: "tech", offset: 0, steps: 135, hash: "987e04b184e1b1135aae91d7a48b36c724716711d889dc510bc41c000b92271c" },
    { seed: 88, players: 6, periods: 8, pack: "tech", offset: 3, steps: 199, hash: "b8987e6cc2966cfbdb6517207c4202daf78b1dc9cabdfe6b98d745ded587afd7" },
] as const;
const profiles = [
    { personality: "frankie" },
    { personality: "casey" },
    { personality: "ada" },
    { personality: "felix" },
    { personality: "morgan" },
    { personality: "sophie" },
    { personality: "jamie" },
    { personality: "luke" },
    { personality: "jane" },
] as const;

for (const baseline of baselines) {
    void test(`preserves the ${baseline.players}-seat NPC game (seed ${baseline.seed})`, async () => {
        const { seed, players, periods, pack, offset } = baseline;
        const env = await GameEnvironment.create({ seed, players, periods, pack });
        const memories = new Map<string, NpcMemory>();
        const hash = createHash("sha256");
        const gameSequence = Number(env.snapshot().gameId.split(":")[1]);
        const relativeId = (value: string) => value.replace(/([a-zA-Z]+):(\d{8})/g,
            (_id, table: string, sequence: string) => `${table}:${Number(sequence) - gameSequence}`);
        const serialize = (record: unknown) => JSON.stringify(record, (_key, value: unknown) => {
            if (typeof value === "string") {
                return relativeId(value);
            }
            if (value && typeof value === "object" && !Array.isArray(value)) {
                const fields = value as Record<string, unknown>;
                return Object.fromEntries(Object.keys(fields).sort().map((key) => [key, fields[key]]));
            }
            return value;
        });
        let result = await env.current();
        let steps = 0;
        while (result.decision) {
            const decision = result.decision;
            const index = decision.observation.players.findIndex((seat) => seat.id === decision.playerId);
            const selected = npcAction(decision, profiles[(index + offset) % profiles.length],
                memories.get(decision.playerId) ?? emptyMemory(), `${seed}:${steps}`);
            if (selected.action.kind === "rights-response") {
                assert.equal(selected.action.quantity % 1000, 0);
            }
            hash.update(serialize({ decision, selected }));
            result = await env.step(selected.action, decision.token);
            memories.set(decision.playerId, selected.nextMemory);
            steps++;
        }
        const rewards = Object.fromEntries(Object.entries(result.rewards).map(([id, reward]) => [relativeId(id), reward]));
        hash.update(serialize({ ...result, rewards }));
        assert.equal(steps, baseline.steps);
        assert.equal(hash.digest("hex"), baseline.hash);
    });
}
