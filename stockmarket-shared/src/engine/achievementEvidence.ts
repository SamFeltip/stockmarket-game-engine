import type { Document_ } from "./model";
import { companyRoles } from "../shared/company-roles";
import { sharesHeld, tradingPrices } from "../shared/suspensions";

export function achievementPosition(game: Pick<Document_<"games">, "prices" | "tradingSuspensions">, player: Document_<"players">)
{
    const valuedStocks = tradingPrices(game, player._id).filter(({ stockKey, value }) =>
        value > 0 && sharesHeld(player, stockKey) > 0);

    return {
        cashOnly: player.cash > 0 && valuedStocks.length === 0,
        allInStock: player.cash === 0 && valuedStocks.length === 1 ? valuedStocks[0].stockKey : undefined,
    };
}

export function shareholdersAheadOfOfficers(seats: Document_<"players">[], stockKey: number)
{
    const roles = new Set(companyRoles(seats, stockKey).map(({ playerId }) => playerId));
    const officers = seats.filter(({ _id }) => roles.has(_id));
    if (officers.length === 0)
    {
        return [];
    }

    const smallestOfficer = Math.min(...officers.map((seat) => sharesHeld(seat, stockKey)));

    return seats.filter((seat) => seat.userId && !roles.has(seat._id) && sharesHeld(seat, stockKey) > smallestOfficer)
        .map(({ _id }) => _id);
}
