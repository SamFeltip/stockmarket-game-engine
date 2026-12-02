import type { ChanceAction, NpcObservation, PersonalityId, StockPrice, Holding } from "../../game-contracts/src";
import { maxRightsPurchase, rightsIssuePrice } from "../../../shared/rights-issue";
import { portfolioWorth } from "../../../shared/settlement";
import { hasTargetedSuspension, sharesHeld, stockholders, type TargetedSuspension } from "../../../shared/suspensions";

type SettlementSeat<Id extends string = string> = { id: Id; cash: number; holdings: readonly Holding[] };
type SuspensionStandings<Id extends string = string> = { selfId: Id; players: readonly SettlementSeat<Id>[] };
const jamieProtectionShare = 0.05;

/** Card offers are validated by the game; strategy chooses the greatest immediate benefit. */
export function chooseChance(observation: NpcObservation): ChanceAction | undefined
{
    return observation.chanceOffers?.filter((offer) => offer.amount > 0)
        .toSorted((a, b) => b.amount - a.amount)[0]?.action;
}

export function rightsPurchase(price: number, maximum: number, cash: number, available: number, issuePrice = rightsIssuePrice): number
{
    return price > issuePrice
        ? maxRightsPurchase(maximum, cash, available, issuePrice) : 0;
}

/** Suspension choices see the revealed settlement, never opponents' private cards during trading. */
export function suspensionChoice(holdings: readonly Holding[], opening: readonly StockPrice[],
    settled: readonly StockPrice[], suspended: readonly number[]): number | undefined
{
    const best = opening.filter((price) => !suspended.includes(price.stockKey))
        .map((price) => ({ stockKey: price.stockKey,
            benefit: (holdings.find((holding) => holding.stockKey === price.stockKey)?.quantity ?? 0)
              * (price.value - (settled.find((item) => item.stockKey === price.stockKey)?.value ?? price.value)) }))
        .toSorted((a, b) => b.benefit - a.benefit || a.stockKey - b.stockKey)[0];

    return best && best.benefit > 0 ? best.stockKey : undefined;
}

export function competitiveSuspensionChoice(selfId: string, players: readonly SettlementSeat[],
    opening: readonly StockPrice[], settled: readonly StockPrice[], suspended: readonly number[]): number | undefined
{
    const selfIndex = players.findIndex((player) => player.id === selfId);
    if (selfIndex === -1 || players.length < 2)
    {
        return undefined;
    }

    const rivalsAhead = (prices: readonly StockPrice[]) =>
    {
        const ownWorth = portfolioWorth(players[selfIndex], prices);
        const deficits = new Map<string, number>();
        for (const [index, rival] of players.entries())
        {
            if (index === selfIndex)
            {
                continue;
            }

            const deficit = Math.round((portfolioWorth(rival, prices) - ownWorth) * 100);
            if (deficit > 0 || (deficit === 0 && index < selfIndex))
            {
                deficits.set(rival.id, deficit);
            }
        }

        return deficits;
    };
    const totalDeficit = (rivals: ReadonlyMap<string, number>) =>
        [...rivals.values()].reduce((total, deficit) => total + deficit, 0);
    const baseline = rivalsAhead(settled);
    let bestCount = baseline.size;
    let bestDeficit = totalDeficit(baseline);
    let stockKey: number | undefined;
    for (const quote of opening.toSorted((a, b) => a.stockKey - b.stockKey))
    {
        const closing = settled.find((price) => price.stockKey === quote.stockKey);
        if (!closing || closing.value <= quote.value || suspended.includes(quote.stockKey))
        {
            continue;
        }

        const projected = rivalsAhead(settled.map((price) => price === closing ? quote : price));
        if ([...projected.keys()].some((id) => !baseline.has(id)))
        {
            continue;
        }

        const deficit = totalDeficit(projected);
        if (projected.size < bestCount || (projected.size === bestCount && deficit < bestDeficit))
        {
            bestCount = projected.size;
            bestDeficit = deficit;
            stockKey = quote.stockKey;
        }
    }

    return stockKey;
}

export function jamieSuspensionChoice(protection: number | undefined, standings: SuspensionStandings,
    opening: readonly StockPrice[], settled: readonly StockPrice[], suspended: readonly number[])
{
    const self = standings.players.find(({ id }) => id === standings.selfId);
    const before = opening.find(({ stockKey }) => stockKey === protection);
    const after = settled.find(({ stockKey }) => stockKey === protection);
    if (self && before && after)
    {
        const benefit = sharesHeld(self, before.stockKey) * (before.value - after.value);
        if (benefit >= jamieProtectionShare * portfolioWorth(self, settled))
        {
            return protection;
        }
    }

    return competitiveSuspensionChoice(standings.selfId, standings.players, opening, settled, suspended) ?? protection;
}

function targetedStandings(input: SuspensionStandings & { opening: readonly StockPrice[];
    settled: readonly StockPrice[]; targeted?: readonly TargetedSuspension[] })
{
    const ranked = input.players.map((player, index) =>
    {
        const prices = input.settled.map((price) =>
            hasTargetedSuspension(input.targeted, price.stockKey, player.id)
                ? input.opening.find(({ stockKey }) => stockKey === price.stockKey) ?? price : price);

        return { id: player.id, index, worth: Math.round(portfolioWorth(player, prices) * 100) };
    });
    const self = ranked.find(({ id }) => id === input.selfId);
    const rivalsAhead = ranked.filter((rival) => self && (rival.worth > self.worth
        || (rival.worth === self.worth && rival.index < self.index)));

    return { worth: (self?.worth ?? 0) / 100, rivalsAhead: new Set(rivalsAhead.map(({ id }) => id)) };
}

/** In Frantic, protect our falling positions or deny gains to rising rivals. */
export function targetedSuspensionChoice<Id extends string>(input: SuspensionStandings<Id> & {
    personality?: PersonalityId;
    opening: readonly StockPrice[]; settled: readonly StockPrice[]; suspended: readonly number[];
    targeted?: readonly TargetedSuspension[];
})
{
    type Choice = { stockKey: number; playerIds: Id[]; benefit: number };
    const jamie = input.personality === "jamie" ? targetedStandings(input) : undefined;
    let best: Choice | undefined;
    let protection: Choice | undefined;
    for (const price of input.opening)
    {
        if (input.suspended.includes(price.stockKey))
        {
            continue;
        }

        const change = (input.settled.find((item) => item.stockKey === price.stockKey)?.value ?? price.value) - price.value;
        const alreadyTargeted = input.targeted?.find((item) => item.stockKey === price.stockKey)?.playerIds;
        const targets = stockholders(input.players, price.stockKey).flatMap((player) =>
        {
            const quantity = sharesHeld(player, price.stockKey);
            const benefit = quantity * change * (player.id === input.selfId ? -1 : 1);

            return benefit > 0 && !alreadyTargeted?.includes(player.id) ? [{ id: player.id, benefit }] : [];
        });
        const own = jamie && targets.find(({ id }) => id === input.selfId);
        if (own && own.benefit > (protection?.benefit ?? 0))
        {
            protection = { stockKey: price.stockKey, playerIds: [own.id], benefit: own.benefit };
        }

        const rivals = jamie ? targets.filter(({ id }) => jamie.rivalsAhead.has(id)) : targets;
        const benefit = rivals.reduce((sum, target) => sum + target.benefit, 0);
        if (benefit > (best?.benefit ?? 0))
        {
            best = { stockKey: price.stockKey, playerIds: rivals.map((target) => target.id), benefit };
        }
    }

    if (jamie && protection && (!best || protection.benefit >= jamieProtectionShare * jamie.worth))
    {
        return protection;
    }

    return best;
}
