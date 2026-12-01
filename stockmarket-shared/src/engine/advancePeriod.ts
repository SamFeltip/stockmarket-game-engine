import { achievementPosition } from "./achievementEvidence";
import { deal } from "./dealing";
import type { MutationContext, Document_ } from "./model";
import { displayGameStocks, settlementInsights } from "./packRules";
import { roundCash, roundPrices, roundPriceSteps } from "../shared/settlement";
import { fail, feedItem, members, netWorth, roundInsights } from "./library";

import { publicSeats } from "./legalActions";
import { gamePeriodNumber, legacyTechRounds, techMarketSteps } from "../shared/packs";
import { nextTradingSuspensions, pendingSuspensions, sharesHeld, tradingPrices } from "../shared/suspensions";

export async function advancePeriod(context: MutationContext, game: Document_<"games">, expectedPeriod: number)
{
    if ((game.status !== "closed" && game.status !== "special_insights") || game.currentPeriod !== expectedPeriod)
    {
        fail("The round has already changed");
    }

    const insights = await roundInsights(context, game);
    // Use the same company order as the web and TV reveal.
    const stocks = await displayGameStocks(context, game);
    const holds = new Set(stocks.filter((stock) => stock.name === "Hold Stock Price").map((stock) => stock.key));
    if (insights.some((insight) => holds.has(insight.stockKey) && !insight.resolved))
    {
        fail("Wait for players to resolve their hold-stock insights");
    }

    const players = await members(context, game._id);
    if (pendingSuspensions(game.currentPeriod, players, insights).length > 0)
    {
        fail("Wait for Share Suspended decisions");
    }

    const effectiveInsights = settlementInsights(game, insights, players, stocks);
    const prices = roundPrices(game.prices, effectiveInsights, stocks, game.suspended);
    const tradingSuspensions = nextTradingSuspensions(game, players);
    const settledPlayers = players.map((seat) => ({ ...seat, cash: roundCash(seat, insights, stocks) }));
    const finalMarket = { prices, tradingSuspensions };
    const revealKeys = stocks.filter((stock) => stock.display).map(({ key }) => key);
    const rankings = publicSeats(settledPlayers, finalMarket);
    for (const seat of settledPlayers)
    {
        await context.db.patch(seat._id, { cash: seat.cash,
            periodStartRanking: rankings.find((item) => item.id === seat._id)!.ranking });
    }

    const achievementForecasts = players.filter(({ userId }) => userId).map(({ _id: playerId }) =>
    {
        const changes = new Map<number, number>();
        for (const card of insights)
        {
            if (card.playerId === playerId && revealKeys.includes(card.stockKey))
            {
                changes.set(card.stockKey, (changes.get(card.stockKey) ?? 0) + card.value);
            }
        }

        return { playerId, down: [...changes].filter(([, change]) => change < 0).map(([key]) => key),
            bankrupt: tradingPrices(game, playerId).filter(({ stockKey, value }) => value > 0 && value + (changes.get(stockKey) ?? 0) <= 0)
                .map(({ stockKey }) => stockKey) };
    });
    const unsuspended = game.suspended.length || game.targetedSuspensions?.length
        ? roundPrices(game.prices, effectiveInsights, stocks, []) : undefined;
    const finished = game.currentPeriod >= game.periodCount;
    await context.db.insert("periodSummaries", { gameId: game._id, period: game.currentPeriod,
        opening: game.prices, settled: prices, achievementForecasts, unsuspended, netWorth: settledPlayers.map((seat, index) =>
        {
            const player = players[index];
            const before = netWorth(player, game);
            const openingQuotes = new Map(tradingPrices(game, seat._id).map(({ stockKey, value }) => [stockKey, value]));
            const settledQuotes = new Map(tradingPrices(finalMarket, seat._id).map(({ stockKey, value }) => [stockKey, value]));
            let worth = before;
            const stockQuotes = revealKeys.map((stockKey) => ({
                stockKey, before: openingQuotes.get(stockKey) ?? 0, after: settledQuotes.get(stockKey) ?? 0,
                quantity: sharesHeld(player, stockKey),
                frozen: tradingSuspensions.some((suspension) => suspension.stockKey === stockKey
                    && !suspension.excludedPlayerIds.includes(seat._id)),
            }));
            const stockValues = stockQuotes.map(({ quantity, before, after }) =>
            {
                worth += quantity * (after - before);
                return worth;
            });

            return { playerId: seat._id, value: netWorth(seat, finalMarket), before,
                stockValues, stockQuotes, cashChange: seat.cash - player.cash, cashAtClose: achievementPosition(finalMarket, seat).cashOnly };
        }) });
    const currentPeriod = finished ? game.currentPeriod : game.currentPeriod + 1;
    const priceHistory = [
        ...game.priceHistory ?? [{ period: game.currentPeriod, prices: game.prices }],
        { period: game.currentPeriod + 1, prices,
            steps: roundPriceSteps(game.prices, effectiveInsights, stocks, game.suspended) },
    ];

    await context.db.patch(game._id, { prices, priceHistory, status: finished ? "finished" : "playing", currentPeriod,
        tradeHistoryStart: game.tradeHistoryStart ?? game.currentPeriod + 1,
        turn: 0, suspended: [], revealProgress: undefined, suspensionPeriod: undefined, targetedSuspensions: undefined,
        tradingSuspensions: tradingSuspensions.length ? tradingSuspensions : undefined,
        currentUserId: players[currentPeriod % players.length].userId,
        currentPlayerId: players[currentPeriod % players.length]._id });

    if (!finished)
    {
        await deal(context, { ...game, currentPeriod }, players);
        const period = gamePeriodNumber(game, currentPeriod);
        const title = legacyTechRounds(game)
            ? `Period ${period} · Round ${currentPeriod % techMarketSteps + 1}` : `Period ${period}`;

        await feedItem(context, { ...game, currentPeriod }, title,
            "Players get another turn", "/static/imgs/icons/Stock.svg", "grey");
        await context.effects.enqueueNextNpc(game._id);
    }
}
