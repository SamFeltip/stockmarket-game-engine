import type { PersonalityId } from "../../game-contracts/src";
export const roster: readonly {
    id: PersonalityId;
    name: string;
    portrait: string;
    tagline: string;
}[] = [
    {
        id: "frankie",
        name: "Frankie Faithful",
        portrait: "/static/imgs/1profile.png",
        tagline: "Trusthouse is my forte.",
    },
    {
        id: "casey",
        name: "Casey Copycat",
        portrait: "/static/imgs/2profile.png",
        tagline: "Someone here knows something.",
    },
    {
        id: "ada",
        name: "Ada Ledger",
        portrait: "/static/imgs/3profile.png",
        tagline: "Show me the cards.",
    },
    {
        id: "felix",
        name: "Felix Fox",
        portrait: "/static/imgs/4profile.png",
        tagline: "You saw what I wanted you to see.",
    },
    {
        id: "morgan",
        name: "Morgan Sharp",
        portrait: "/static/imgs/5profile.png",
        tagline: "Every move has a price.",
    },
    {
        id: "sophie",
        name: "Sophie Stakes It All",
        portrait: "/static/imgs/aiony.jpg",
        tagline: "Find the safest bet, then stake the lot.",
    },
    {
        id: "jamie",
        name: "Jamie",
        portrait: "/static/imgs/ian.jpg",
        tagline: "Every share has to earn its place.",
    },
    {
        id: "luke",
        name: "Luke",
        portrait: "/static/imgs/charles.jpg",
        tagline: "A good position earns its keep.",
    },
    {
        id: "jane",
        name: "Jane Gain",
        portrait: "/static/imgs/jurica.jpg",
        tagline: "Steady gains count.",
    },
];
