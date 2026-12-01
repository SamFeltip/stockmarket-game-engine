import type { Action, NpcProfile } from "../packages/game-contracts/src";
import type { ChanceKind, DeckCard } from "../shared/chance-cards";
import type { TradingSuspension } from "../shared/suspensions";
import type { Pack } from "../shared/packs";
import type { CompanyRole } from "../shared/company-roles";

// Platform-neutral IDs are structurally compatible with the live persistence adapter.
export type Id<T extends string> = string & { __tableName: T };
type Prices = { stockKey: number; value: number }[];
export interface TradeAchievementEvidence {
    cashOnly?: boolean;
    allInStock?: number;
    maxed?: boolean;
    roleAfter?: CompanyRole;
    beforeWorth?: number;
    afterWorth?: number;
    roleLeaders?: Id<"players">[];
}
export interface PortfolioMove {
    turn: number;
    before: number;
    after: number;
    chanceKind?: ChanceKind;
}
type Qualification = { stockKey: number; order: number }[];
export interface Tables {
    games: {
        code: string; hostId?: Id<"users">; spectatorHostId?: Id<"users">; tvTokenHash?: string;
        currentUserId?: Id<"users">; currentPlayerId?: Id<"players">;
        rulesVersion?: number; rosterRevision?: number; catalogVersion?: string; tradeHistoryStart?: number;
        periodCount: number; currentPeriod: number; turn: number;
        pack?: Pack; techStart?: number; standardPeriodCount?: number; techPeriodCount?: number;
        status: "waiting" | "playing" | "closed" | "special_insights" | "finished";
        prices: Prices; priceHistory?: { period: number; prices: Prices; steps?: { stockKey: number; values: number[]; count: number }[] }[];
        suspended: number[]; revealProgress?: { step: number; summary: boolean }; suspensionPeriod?: number;
        targetedSuspensions?: { stockKey: number; playerIds: Id<"players">[] }[];
        tradingSuspensions?: TradingSuspension<Id<"players">>[];
        rightsIssue?: {
            insightId: Id<"playerInsights">; stockKey: number; actorPlayerId: Id<"players">;
            period: number; turn: number; index: number; completed?: boolean;
            offers: { playerId: Id<"players">; held: number; maximum: number; purchased?: number }[];
        };
    };
    players: {
        gameId: Id<"games">; userId?: Id<"users">;
        controller?: { kind: "human"; userId: Id<"users"> } | { kind: "npc"; personality: NpcProfile["personality"] };
        seatOrder?: number; periodStartRanking?: number;
        cash: number; active: boolean; chairmanSince?: Qualification; directorSince?: Qualification;
        holdings: { stockKey: number; quantity: number }[];
    };
    users: { name: string; profileRoot: string; email?: string; emailVerificationTime?: number; isAnonymous?: boolean };
    stocks: { key: number; name: string; startingValue: number; imagePath: string;
        secondaryImagePath: string; variation: number; display: boolean };
    insights: { key: number; stockKey: number; description: string; value: number };
    playerInsights: { gameId: Id<"games">; playerId: Id<"players">; period: number; stockKey: number;
        description: string; value: number; resolved: boolean; used?: boolean; catalogCardId?: string; chanceKind?: ChanceKind;
        debentureRule?: DeckCard["debentureRule"]; forecast?: DeckCard["forecast"] };
    gameCatalogs: { gameId: Id<"games">; version: string; cards: DeckCard[] };
    gameActions: { gameId: Id<"games">; period: number; turn: number; actorPlayerId: Id<"players">;
        action: Action | { kind: "government-loan"; insightId: Id<"playerInsights"> }
        | { kind: "debenture"; insightId: Id<"playerInsights">; stockKey: number };
        unitPrice?: number; rightsIssueId?: Id<"playerInsights">; rightsStockKey?: number; rightsHeld?: number;
        achievement?: TradeAchievementEvidence };
    periodSummaries: { achievementForecasts?: { playerId: Id<"players">; down: number[]; bankrupt: number[] }[];
        unsuspended?: Prices;
        gameId: Id<"games">; period: number; opening: Prices; settled: Prices; netWorth?: { playerId: Id<"players">; value: number; before?: number; cashChange?: number; stockValues?: number[]; cashAtClose?: boolean;
        stockQuotes?: { stockKey: number; before: number; after: number; quantity?: number; frozen?: boolean }[] }[] };
    feed: { gameId: Id<"games">; period: number; title: string; message: string; imageRoot: string; colour: string;
        debenturePayout?: number; redemptionName?: string; cashBonus?: number; stockKey?: number; quantity?: number;
        rightsDeclined?: boolean; suspension?: { targeted?: Id<"players">[] };
        playerId?: Id<"players">; portfolio?: PortfolioMove; roleBefore?: CompanyRole; roleAfter?: CompanyRole; bargainRound?: number; chartPeriod?: number };
}
export type Table = keyof Tables;
export type Document_<T extends Table> = Tables[T] & { _id: Id<T>; _creationTime: number };
export interface IndexRange<T extends Table> {
    eq<K extends keyof Tables[T]>(field: K, value: Tables[T][K]): IndexRange<T>;
}
export interface Selection<T extends Table> {
    withIndex(name: string, range: (query: IndexRange<T>) => IndexRange<T>): Selection<T>;
    collect(): Promise<Document_<T>[]>;
    unique(): Promise<Document_<T> | null>;
    first(): Promise<Document_<T> | null>;
}
export interface GameStore {
    get<T extends Table>(id: Id<T>): Promise<Document_<T> | null>;
    query<T extends Table>(table: T): Selection<T>;
    insert<T extends Table>(table: T, value: Tables[T]): Promise<Id<T>>;
    patch<T extends Table>(id: Id<T>, value: Partial<Tables[T]>): Promise<void>;
}
export interface QueryContext { db: GameStore }
export interface MutationContext extends QueryContext {
    random(): number;
    effects: {
        enqueueNextNpc(gameId: Id<"games">): Promise<void>;
        npcRightsLater?(command: { gameId: Id<"games">; insightId: Id<"playerInsights">; index: number }): Promise<void>;
        npcSuspensionLater?(command: { gameId: Id<"games">; insightId: Id<"playerInsights"> }): Promise<void>;
        finishRightsLater(command: { gameId: Id<"games">; insightId: Id<"playerInsights"> }): Promise<void>;
    };
}
