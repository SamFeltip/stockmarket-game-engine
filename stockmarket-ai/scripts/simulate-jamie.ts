import { GameEnvironment, emptyMemory, npcAction, roster } from "../src/index";
import { random, shuffled } from "../../stockmarket-shared/src/packages/npc-engine/src/random";
import type { NpcMemory, NpcProfile, PersonalityId } from "../../stockmarket-shared/src/packages/game-contracts/src/index";
import type { Pack } from "../../stockmarket-shared/src/shared/packs";

const jamieMatchups: Record<string, PersonalityId[]> = {
    "Sophie duel": ["sophie"],
    "Morgan duel": ["morgan"],
    "Hard four": ["morgan", "ada", "felix"],
    "Mixed six": ["sophie", "morgan", "ada", "felix", "casey"],
};
const lukeMatchups: Record<string, PersonalityId[]> = {
    "Classic four with Sophie": ["jamie", "sophie", "ada"],
    "Classic four": ["jamie", "morgan", "felix"],
    "Classic six": ["jamie", "sophie", "morgan", "ada", "felix"],
    "Frantic four": ["jamie", "ada", "sophie"],
    "Tech four": ["jamie", "ada", "felix"],
};
const janeMatchups: Record<string, PersonalityId[]> = {
    "Classic concentrated": ["jamie", "luke", "felix"],
    "Classic mixed": ["luke", "sophie", "ada"],
    "Classic six with Jamie and Luke": ["jamie", "luke", "sophie", "morgan", "ada"],
    "Frantic with Jamie and Ada": ["jamie", "ada", "luke"],
    "Tech with Jamie and Felix": ["jamie", "felix", "ada"],
};
const mode = process.argv[2];
const matchups = mode === "--jane" ? janeMatchups : mode === "--luke" ? lukeMatchups : jamieMatchups;
const [firstSeed, seedsPerMatchup, ...focusProfiles] = process.argv.slice(matchups === jamieMatchups ? 2 : 3);
const start = Number(firstSeed);
const count = Number(seedsPerMatchup);
const entries = focusProfiles as PersonalityId[];
if (!Number.isSafeInteger(start) || start < 0 || !Number.isSafeInteger(count) || count < 1 || !Number.isSafeInteger(start + count)
    || entries.length === 0 || entries.some((id) => !roster.some((entry) => entry.id === id))) {
    throw new Error("Usage: npm run simulate:jamie -- [--luke|--jane] <first seed> <seeds per matchup> <focus personalities...>");
}

for (const [matchup, opponents] of Object.entries(matchups)) {
    const pack: Pack | undefined = matchup.startsWith("Frantic") ? "frantic" : matchup.startsWith("Tech") ? "tech" : undefined;
    for (const personality of entries) {
        for (let seed = start; seed < start + count; seed++) {
            const environment = await GameEnvironment.create({
                seed, players: opponents.length + 1, periods: matchups === lukeMatchups ? 6 : 6 + seed % 5, pack,
            });
            let result = await environment.current();
            const seats = result.decision!.observation.players;
            const order = shuffled([personality, ...opponents].map((id, index) => ({ id, focus: index === 0 })),
                random(`Jamie:seats:${seed}:${matchup}`));
            const focus = seats[order.findIndex((seat) => seat.focus)].id;
            const assignments = new Map(seats.map((seat, index) => [seat.id, order[index].id]));
            const memories = new Map<string, NpcMemory>();
            let trades = 0;
            let sales = 0;
            let passes = 0;
            let rights = 0;
            const decisions: number[] = [];
            while (result.decision) {
                const view = result.decision;
                const profile: NpcProfile = { personality: assignments.get(view.playerId)! };
                const before = performance.now();
                // Keep the deal seed out of the policy inputs.
                const selected = npcAction(view, profile, memories.get(view.playerId) ?? emptyMemory(),
                    `Jamie:policy:${view.observation.period}:${view.observation.turn}:${view.playerId}`);
                if (view.playerId === focus && view.phase === "trading") {
                    decisions.push(performance.now() - before);
                    trades++;
                    sales += Number(selected.action.kind === "sell");
                    passes += Number(selected.action.kind === "pass");
                }
                if (view.playerId === focus && selected.action.kind === "rights-response" && selected.action.quantity > 0) {
                    rights++;
                }
                memories.set(view.playerId, selected.nextMemory);
                result = await environment.step(selected.action, view.token);
            }

            const value = result.rewards[focus];
            const rival = Math.max(...Object.entries(result.rewards)
                .filter(([id]) => id !== focus).map(([, wealth]) => wealth));
            console.log(JSON.stringify({ matchup, personality, seed, value, rival, trades, sales, passes, rights, decisions }));
        }
    }
}
