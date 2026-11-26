# Jane Gain NPC experiments

Jane Gain aims for first place over repeated games. I started with Jamie’s legal, multi-turn planner. It can switch stocks, keep cash, or use the full available balance. Jamie and Luke are the controls. Experiments use the same seats, card seeds and decision seeds for each focus policy, always in four- or six-player games against Hard NPCs.

The five lineups cover three Classic matchups and one each in Frantic and Tech. I use first-place rate to select a policy and track final wealth and the lead over the richest rival as secondary measures. A tie counts as half a win.

## Experiment 1 · Use rival trades as additional evidence

Jamie’s forecast takes 80% of the sampled price change and adds a credibility-weighted rival signal. Jane’s first version keeps the full sampled forecast and adds a stronger rival signal. Only rivals whose past trades showed positive credibility on that stock contribute, and Jamie’s original position sizing and downside penalty stay in place. This tests whether repeated winners can gain from public trade evidence without discounting the cards they actually hold.

## Experiment 2 · Change the downside objective

Keeping Jamie’s forecasts, I tested removing the downside penalty, raising it from 0.05 to 0.25, and averaging a logarithmic utility with the original wealth score. The logarithmic variant put 70% of the weight on utility with diminishing returns to large gains. The higher penalty and log utility gave up too many winning opportunities in Classic.

## Experiment 3 · Price the opportunity cost of playing a card

Jane uses Jamie’s ordinary trade forecasts and scores a card against the expected gain from a planned trade. For Rights Issues, she estimates how many shares each eligible player can buy at the issue price and remaining supply, then discounts her gain when the richest rival also benefits. She values a stock redemption by its payout minus the worth of the shares surrendered. She uses only the offered legal cards and public positions.

| Tuning trial | Classic wins / 66 | Frantic wins / 22 | Tech wins / 22 |
| --- | ---: | ---: | ---: |
| Jamie control | 24 | 3 | 6 |
| Luke control | 24 | 3 | 6 |
| Full forecast, no rival signal | 20 | 4 | 6 |
| Full forecast, 0.35 rival signal | 23 | 2 | 6 |
| Full forecast, 0.75 rival signal | 17 | 1 | 6 |
| Jamie forecast, no downside penalty | 24 | 3 | 6 |
| Jamie forecast, 0.25 downside penalty | 19 | 2 | 6 |
| Jamie forecast, 70% logarithmic utility | 15 | 2 | 6 |
| Chance card opportunity cost | 26 | 2 | 7 |

A high first-place bonus on the last Classic trade won 23 of 66. A faster Frantic strategy that reacted to nominal trade gains won 2 of 22. I selected the chance-card comparison for Classic and Tech. For Frantic I kept immediate chance-card priority and selected the full sampled forecast without the rival trade signal.

The tuning seeds were 103000–103021. Average Frantic wealth was particularly sensitive to a few very large payouts, so I selected by wins instead of the wealth average.

## Held-out validation

The final rules were evaluated on 48 fresh seeds, 115000–115047. Each policy played 240 games in the same five lineups, with three Classic matchups and one each for Frantic and Tech.

| Pack | Games per policy | Jane wins | Jamie wins | Luke wins |
| --- | ---: | ---: | ---: | ---: |
| Classic | 144 | 56 | 53 | 54 |
| Frantic | 48 | 11 | 9 | 9 |
| Tech | 48 | 22 | 18 | 18 |
| **All five lineups** | **240** | **89** | **80** | **81** |

Jane won 37.1% of games. Her paired advantage was 3.75 percentage points over Jamie (approximate 95% interval +0.74 to +6.76) and 3.33 points over Luke (+0.17 to +6.49). The intervals use each seed’s average paired difference across the five lineups. Her average Classic wealth was £1,427,715, compared with Jamie’s £1,316,851. The Classic lineup with Sophie and Ada was an exception: Jane won one fewer game than Jamie and two fewer than Luke there. Frantic remained Jane’s lowest win-rate pack.

The deployed policy uses the existing `jurica.jpg` portrait. Results cover the five listed matchups at Hard difficulty and leave human performance unmeasured.

Run the held-out simulations from the repository root using Node.js 22.18 or newer:

```sh
npm run --silent simulate:jane --prefix stockmarket-ai -- 115000 48 jane jamie luke
```

The runner emits a JSON record for each completed game with the focus player’s final net worth, the richest rival’s net worth and decision statistics.
