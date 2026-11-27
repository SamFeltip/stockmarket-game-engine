import { tradingPrices } from "../shared/suspensions";
import type { MutationContext, QueryContext, Document_, Id } from "./model";
import { restoreDirectorPriority } from "./roleHistory";
import { cashStock, type ChanceKind } from "../shared/chance-cards";
import { portfolioWorth } from "../shared/settlement";
import { stockCatalog } from "../catalog";
export class GameError extends Error {}
export function fail(message: string): never { throw new GameError(message); }
export async function members(context: QueryContext, gameId: Id<"games">)
{
    const seats = await context.db.query("players").withIndex("by_game", (q) => q.eq("gameId", gameId)).collect();

    const order = new Map(seats.map((seat, index) => [seat._id, seat.seatOrder ?? index]));

    return await restoreDirectorPriority(context, gameId,
        seats.toSorted((a, b) => order.get(a._id)! - order.get(b._id)!));
}

export async function seedStocks(context: MutationContext)
{
    if (!await context.db.query("stocks").withIndex("by_key", (q) => q.eq("key", cashStock.key)).unique())
    {
        await context.db.insert("stocks", cashStock);
    }

    // Correct the old default for future games without changing saved game quotes or history.
    const natwest = await context.db.query("stocks").withIndex("by_key", (q) => q.eq("key", 12)).unique();
    if (natwest?.startingValue === 9)
    {
        await context.db.patch(natwest._id, { startingValue: 8 });
    }

    if (await context.db.query("stocks").withIndex("by_key", (q) => q.eq("key", stockCatalog[0].key)).first())
    {
        return;
    }

    for (const stock of stockCatalog)
    {
        await context.db.insert("stocks", stock);
    }
}

export async function roundInsights(context: QueryContext, game: Document_<"games">)
{
    return await context.db.query("playerInsights").withIndex("by_game_period", (q) =>
        q.eq("gameId", game._id).eq("period", game.currentPeriod)).collect();
}

type FeedDetails = Omit<Document_<"feed">,
    "_id" | "_creationTime" | "gameId" | "period" | "title" | "message" | "imageRoot" | "colour" | "chartPeriod">;

export async function feedItem(context: MutationContext, game: Document_<"games">, title: string,
    message: string, imageRoot: string, colour = "", details: FeedDetails = {})
{
    await context.db.insert("feed", {
        gameId: game._id, period: game.currentPeriod, title, message, imageRoot, colour, ...details,
        ...((details.bargainRound !== undefined || details.portfolio) && { chartPeriod: game.currentPeriod }),
    });
}

export function portfolioMove(game: Document_<"games">, player: Document_<"players">, updated = player,
    chanceKind?: ChanceKind, turn = game.turn)
{
    return { playerId: player._id, portfolio: {
        turn, before: netWorth(player, game), after: netWorth(updated, game), chanceKind,
    } };
}

export function netWorth(player: Document_<"players">, game: Pick<Document_<"games">, "prices" | "tradingSuspensions">)
{
    return portfolioWorth(player, tradingPrices(game, player._id));
}
