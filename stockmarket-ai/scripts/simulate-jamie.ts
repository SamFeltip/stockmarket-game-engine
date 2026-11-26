import { GameEnvironment, emptyMemory, npcAction, roster } from "../src/index";
import { random, shuffled } from "../../stockmarket-shared/src/packages/npc-engine/src/random";
import type { NpcMemory, NpcProfile, PersonalityId } from "../../stockmarket-shared/src/packages/game-contracts/src/index";

const matchups: Record<string, PersonalityId[]> = {
    "Sophie duel": ["sophie"],
    "Morgan duel": ["morgan"],
    "Hard four": ["morgan", "ada", "felix"],
    "Mixed six": ["sophie", "morgan", "ada", "felix", "casey"],
};
const start = Number(process.argv[2]);
const count = Number(process.argv[3]);
const entries = process.argv.slice(4) as PersonalityId[];
if (!Number.isSafeInteger(start) || start < 0 || !Number.isSafeInteger(count) || count < 1 || !Number.isSafeInteger(start + count)
    || entries.length === 0 || entries.some((id) => !roster.some((entry) => entry.id === id))) {
    throw new Error("Usage: npm run simulate:jamie -- <first seed> <seeds per matchup> <focus personalities...>");
}

for (const [matchup, opponents] of Object.entries(matchups)) {
    for (const personality of entries) {
        for (let seed = start; seed < start + count; seed++) {
            const environment = await GameEnvironment.create({ seed, players: opponents.length + 1, periods: 6 + seed % 5 });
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
            const decisions: number[] = [];
            while (result.decision) {
                const view = result.decision;
                const profile: NpcProfile = { personality: assignments.get(view.playerId)!, difficulty: "hard" };
                const before = performance.now();
                const selected = npcAction(view, profile, memories.get(view.playerId) ?? emptyMemory(),
                    `Jamie:policy:${seed}:${view.observation.period}:${view.observation.turn}:${view.playerId}`);
                if (view.playerId === focus && view.phase === "trading") {
                    decisions.push(performance.now() - before);
                    trades++;
                    sales += Number(selected.action.kind === "sell");
                    passes += Number(selected.action.kind === "pass");
                }
                memories.set(view.playerId, selected.nextMemory);
                result = await environment.step(selected.action, view.token);
            }

            const value = result.rewards[focus];
            const rival = Math.max(...Object.entries(result.rewards)
                .filter(([id]) => id !== focus).map(([, wealth]) => wealth));
            console.log(JSON.stringify({ matchup, personality, seed, value, rival, trades, sales, passes, decisions }));
        }
    }
}
