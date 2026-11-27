import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { GameEnvironment, npcAction, emptyMemory } from "../src/index";
import type { NpcMemory } from "../src/index";

// Hash the contents of every private decision view, action, returned memory and reason, plus final rewards.
// Normalize database IDs and object key order so setup inserts and object construction order do not affect the comparison.
const baselines = [
    { seed: 42, players: 6, periods: 6, pack: "classic", offset: 0, steps: 126, hash: "e25d114ba4ab0b4a85a6ddc6372ec9711c4145f02c1dcb7aa7e55167110ea81f" },
    { seed: 718, players: 6, periods: 10, pack: "classic", offset: 3, steps: 208, hash: "32fc4a3fcabbcbfdef86e9100de2f793d1353a97a13e39eb998038006e8da2e2" },
    { seed: 31, players: 6, periods: 6, pack: "frantic", offset: 0, steps: 179, hash: "fad287cdcbe5f97665f70d493b151704d0b20e0d490b9125aae45c6abc0a2fe1" },
    { seed: 34, players: 6, periods: 7, pack: "frantic", offset: 3, steps: 194, hash: "4aa732e0cf9b1aa3bfe48244294473b4e3eaf204d3a8806a810e58331bbc0100" },
    { seed: 72, players: 6, periods: 6, pack: "tech", offset: 0, steps: 128, hash: "56c62a43a03679c92cab19f4e8dc0c816a7b018688c0e54cbed189263f52be59" },
    { seed: 88, players: 6, periods: 8, pack: "tech", offset: 3, steps: 195, hash: "51681bf5d09580cfceb12bc3b3c029e7277cd8fa8c5df47412ae76a8721f076f" },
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
