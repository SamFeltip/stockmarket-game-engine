# Luke NPC experiments

Luke starts from Jamie’s sampled, multi-turn legal trade planner. Classic win rate is the primary metric. Frantic and Tech games check that Luke can finish and compete under their own rules.

## Production examples

I read a bounded sample of 12 recent completed production games, with four Classic, seven Frantic and one Tech. Ten were won by player characters. Example finished standings included these winners.

| Pack | Seats | Winner | Final net worth |
| --- | ---: | --- | ---: |
| Classic | 5 | Samevening | £2,316,000 |
| Classic | 6 | Samevening | £2,889,000 |
| Classic | 4 | Felix Fox (NPC) | £248,000 |
| Frantic | 5 | Example | £5,545,076,820 |
| Frantic | 5 | Ada Ledger (NPC) | £1,099,426,520 |
| Tech | 4 | Samevening | £10,107,720 |

A second query examined up to 12 recent completed Classic games in the same window and found eight human wins. Those winners made 4–11 ordinary sales and 3–9 same-period sell-to-other-stock switches each in the recorded action history. Seven finished with at least 68% of their net worth in a single holding, and recorded purchases crossed the 50,000- or 100,000-share company-role thresholds at least twice in each game. In one four-seat game, samatwork finished at £2,684,000 with six recorded same-period switches and about 69% of final wealth in the largest holding. Some sales avoided large falls, while others preceded gains. The sample includes repeat winners, so I treated these patterns as hypotheses about concentration and rotation.

## Experiment 1

Jamie already rotates and can fully allocate, so I kept those rules. In Classic, Luke tests legal lot sizes that reach or retain a company-role holding. It credits half the largest known negative card when the threshold is uncontested by rival holdings. This is an estimate of protection from the live role rules, which can cancel an eligible negative card at settlement.

Across 48 four- to six-player Classic matches, the influence version matched Jamie’s 39.6% win rate. Average wealth rose from £818,208 to £865,094. Mean relative lead stayed at −0.181 to three decimals, and the four-player lineup without Sophie lost about 0.06 relative lead. The rule predicted protection from limited information and gave it too much weight in some decisions. I removed it before Experiment 2.

## Experiment 2

In the final Classic period, project each rival’s existing portfolio under the same sampled share prices as Luke’s. Estimate the chance that each candidate finishes first, with half credit for tied wealth. Add that probability times 80% of Luke’s current wealth to the planner’s value score. Keep Jamie’s original valuation for earlier periods and the other packs. This directly tests prioritising first place when there are no later periods to recover.

On the same 48 Classic matches, this version raised average wealth to £835,865 and relative lead to −0.175. It still won 39.6%. The lineup with Sophie gained one win and the six-player lineup lost one. A rival’s holdings can change substantially before settlement, especially in the larger game, so the early final-period projection needs less weight.

## Experiment 3

Test roughly one-quarter and three-quarter legal lot sizes in Classic alongside Jamie’s half-size and maximum options. Keep all-in opportunities and give the planner more ways to release cash for a rotation or keep a partial stake. Remove duplicate lot sizes within a single stock and side so they take only one slot in the candidate list. Lower the first-place bonus multiplier to 0.35 before Luke’s last trade while keeping 0.8 on that last decision.

| Classic tuning policy | Wins in 48 games | Mean wealth | Mean relative lead |
| --- | ---: | ---: | ---: |
| Jamie control | 19 | £818,208 | −0.181 |
| Luke 1 · Estimate company-role protection | 19 | £865,094 | −0.181 |
| Luke 2 · Prioritise first place in the final period | 19 | £835,865 | −0.175 |
| Luke 3 · Add lot sizes and discount early rival projections | 20 | £820,438 | −0.135 |

Relative lead is `(own net worth − richest rival’s net worth) / (own net worth + richest rival’s net worth)`, with zero when both values are zero. Wins give half credit for ties. The third version gained the most relative lead, including an improvement from −0.273 to −0.170 in the six-seat lineup. Its 95th-percentile Classic decision took 2.43 ms locally. I selected this version for fresh-seed validation.

The tuning set uses seeds 81000–81015, six periods, and five lineups. The three Classic lineups feature Jamie, Morgan, Felix, Sophie and Ada across four- and six-seat games. Frantic and Tech each use a four-seat lineup. All NPCs use Hard and the focus player has the same seat, card seed and decision seeds as Jamie in the paired control. The tables exclude the earlier two-seat trials.

On the first fresh seed set, 91400–91435, Version 3 won 32.4% of 108 Classic games against Jamie’s 41.7%. The largest loss was in the six-seat lineup, where the win rate fell from 47.2% to 33.3%. Mean relative lead fell by 0.057, with an approximate paired 95% interval from −0.094 to −0.020. Scanning more sizes throughout every round increased decision time and did not reliably improve early rotations.

I restricted the additional lot sizes and first-place scoring to Luke’s last ordinary trading decision in the final Classic period. Earlier trading now uses Jamie’s original scoring and lot sizes. This also reduces how often an approximate forecast of current rival holdings can displace a higher-value plan.

## Final validation

I used a second untouched seed range, 92800–92847, for 240 games per policy. The final version and Jamie took the same seats in matching games.

| Lineup | Games per policy | Jamie wins | Luke wins | Jamie mean wealth | Luke mean wealth |
| --- | ---: | ---: | ---: | ---: | ---: |
| Classic four with Morgan and Felix | 48 | 14 | 14 | £672,792 | £658,167 |
| Classic four with Sophie and Ada | 48 | 14 | 15 | £780,729 | £782,729 |
| Classic six | 48 | 15 | 15 | £556,677 | £532,073 |
| **All Classic** | **144** | **43** | **44** | **£670,066** | **£657,656** |
| Frantic four | 48 | 12 | 12 | £719,188,540 | £719,188,540 |
| Tech four | 48 | 21 | 21 | £7,795,442 | £7,795,442 |

Luke won 30.6% of Classic games, one more win than Jamie’s 29.9%, with lower mean wealth. The paired change in mean relative lead was +0.002, with an approximate 95% interval from −0.015 to +0.020. The data leave open which NPC would win more over a larger sample. Luke’s distinct rule targets first place late in Classic and reuses Jamie’s policy in Frantic and Tech, where all 96 Luke games completed and matched the corresponding Jamie outcomes.

Luke uses the existing `charles.jpg` portrait. Reproduce the final validation from the workspace root with Node.js 22.18 or newer:

```sh
npm run --silent simulate:luke --prefix stockmarket-ai -- 92800 48 jamie luke
```

The runner emits one JSON record per game. The live game uses the same NPC policies and engine rules. The simulation includes four- and six-seat games and uses only scripted opponents, so the results leave human performance unmeasured.
