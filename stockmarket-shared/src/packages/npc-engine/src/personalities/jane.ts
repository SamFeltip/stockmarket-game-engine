import type { NpcAction, NpcObservation } from "../../../game-contracts/src";
import { rightsAvailable, rightsEntitlement, rightsIssueOrder, rightsPriceFor } from "../../../../shared/rights-issue";
import { sharesHeld } from "../../../../shared/suspensions";
import { chooseChance, rightsPurchase } from "../chance";
import type { Estimate } from "../estimate";
import { plan } from "../planning";

export function jane(observation: NpcObservation, estimates: readonly Estimate[]): NpcAction
{
    const immediate = observation.pack === "frantic" ? chooseChance(observation) : undefined;
    if (immediate)
    {
        return immediate;
    }

    const trade = plan(observation, estimates, { downsideWeight: 0.05, maximumAllocation: 1 });
    if (observation.pack === "frantic" || !observation.chanceOffers?.length)
    {
        return trade;
    }

    const opening = new Map(observation.prices.map(({ stockKey, value }) => [stockKey, value]));
    const expected = new Map(estimates.map(({ stockKey, change }) =>
        [stockKey, Math.max(0, (opening.get(stockKey) ?? 0) + change)]));
    const self = observation.players.find((player) => player.id === observation.selfId)!;
    const worth = new Map(observation.players.map((player) => [
        player.id, player.cash + player.holdings.reduce((total, { stockKey, quantity }) =>
            total + quantity * (expected.get(stockKey) ?? 0), 0),
    ]));
    const leadingRival = Math.max(0, ...observation.players.filter((player) => player.id !== self.id)
        .map((player) => worth.get(player.id)!));
    const seats = rightsIssueOrder(observation.players.map((player) => ({ ...player, _id: player.id })), self.id);
    const rightsScore = (stockKey: number) =>
    {
        const quote = opening.get(stockKey) ?? 0;
        const issuePrice = rightsPriceFor(observation.pack, quote);
        const edge = (expected.get(stockKey) ?? 0) - issuePrice;
        let available = rightsAvailable(seats, stockKey, observation.pack);
        let gain = 0;
        let leaderAfter = 0;
        for (const seat of seats)
        {
            const maximum = rightsEntitlement(sharesHeld(seat, stockKey), observation.pack, seat.id === self.id);
            const quantity = rightsPurchase(quote, maximum, seat.cash, available, issuePrice);

            available -= quantity;
            if (seat.id === self.id)
            {
                gain = quantity * edge;
            }
            else
            {
                leaderAfter = Math.max(leaderAfter, worth.get(seat.id)! + quantity * edge);
            }
        }

        return gain - 0.65 * Math.max(0, leaderAfter - leadingRival);
    };

    let best: NpcAction = trade;
    let bestScore = trade.kind === "pass" ? 0 : Math.max(0, trade.quantity * (trade.kind === "buy" ? 1 : -1)
        * ((expected.get(trade.stockKey) ?? 0) - (opening.get(trade.stockKey) ?? 0)));
    for (const { action, amount } of observation.chanceOffers)
    {
        const score = action.kind === "rights-issue" ? rightsScore(action.stockKey)
            : action.kind === "debenture" ? amount - sharesHeld(self, action.stockKey) * (expected.get(action.stockKey) ?? 0)
                : amount;
        if (score > bestScore)
        {
            best = action;
            bestScore = score;
        }
    }

    return best;
}
