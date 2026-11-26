# Jamie NPC experiments

I started Jamie as an exact copy of Sophie’s policy. Both sampled the unseen deck, applied Morgan’s credibility adjustment, and took the largest available lot of their preferred stock. The first experiment checked that the clone reproduced Sophie’s results with the same seats, card deals and decision seeds.

The main measure is final wealth relative to the richest opponent. For each game, relative lead is `(own wealth − richest opponent wealth) / (own wealth + richest opponent wealth)`, with zero assigned if both finish at zero. I also tracked win rate with half credit for ties, absolute net worth, trading decisions and decision latency.

The 1,440 games use the Classic in-memory game with its real dealing, legality and settlement. Each run varies the game length from six to ten periods and shuffles seats by seed. Opponents use Hard difficulty. The four matchups are a Sophie duel, a Morgan duel, a four-seat game against Morgan, Ada and Felix, and a six-seat game that adds Sophie and Casey. An older benchmark ranked Morgan, Ada and Felix highest by average Hard net worth.

## Baseline

Across seeds 41000–41023, the clone matched Sophie’s final wealth, strongest rival’s wealth, and decision counts in all 96 paired games. Sophie averaged £149,505 across the four line-ups and won 13.0% of games with half credit for ties. In the Sophie mirror she earned 52.1%. She recorded zero ordinary sales and passed on 79.2% of her trading turns, including turns after spending her cash.

## First change

Sophie never sells ordinary shares and looks at the purchase in front of her. If later cards turn against her holdings, her policy can leave substantial capital in a losing stock. Jamie now scores a bounded set of legal plans over the remaining turns of the period. The plans can sell, buy, switch stocks, split an investment or pass. Jamie keeps Sophie’s forecasts and ability to invest all available cash. The first setting subtracts 0.25 times the root-mean-square projected portfolio loss from expected settlement wealth.

## Tuning experiments

I replayed the same 96 scenarios with four settings. The adaptive version used a 0.35 downside penalty when Jamie’s marked portfolio was at least 15% ahead of the richest rival and 0.05 elsewhere.

| Focus policy | Win rate | Mean final net worth | Mean relative lead |
| --- | ---: | ---: | ---: |
| Sophie and Jamie’s original clone | 13.0% | £149,505 | −0.515 |
| Hard Felix | 30.2% | £509,932 | −0.176 |
| Hard Ada | 33.3% | £566,464 | −0.137 |
| Hard Morgan | 43.8% | £807,391 | −0.019 |
| Jamie, 0.25 downside weight, 65% stock cap | 44.8% | £786,750 | −0.018 |
| Jamie, 0.25 downside weight, full allocation | 57.3% | £1,220,875 | +0.128 |
| Jamie, adaptive downside weight, full allocation | 60.4% | £1,167,932 | +0.120 |
| Jamie, 0.05 downside weight, full allocation | 61.5% | £1,265,438 | +0.148 |

The full-allocation planner’s 0.25 version sold on 27.9% of trading turns. Keeping that risk setting and imposing a 65% position cap lowered both wealth and relative lead. The 0.05 version led the tuning set on all three headline measures. The differences between the uncapped planners are small relative to the gain over Sophie, so I selected the simplest of the leading settings and reserved fresh seeds for validation.

## Held-out results

I ran the final Jamie, original Sophie and Hard Morgan on seeds 71000–71047. Each policy played 192 games across the same four line-ups. The tables compare each focus policy in the same seat against the same opponents.

| Focus policy | Win rate | Mean final net worth | Mean relative lead | Sales | Passes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Sophie | 13.5% | £154,010 | −0.509 | 0.0% | 80.4% |
| Hard Morgan | 54.2% | £1,088,820 | +0.092 | 31.8% | 11.3% |
| Jamie | 61.5% | £1,398,331 | +0.171 | 28.0% | 23.9% |

| Jamie’s line-up | Games | Win rate | Mean final net worth | Mean relative lead |
| --- | ---: | ---: | ---: | ---: |
| Sophie duel | 48 | 97.9% | £1,684,656 | +0.720 |
| Morgan duel | 48 | 66.7% | £1,720,615 | +0.174 |
| Hard four | 48 | 41.7% | £1,184,250 | −0.099 |
| Mixed six | 48 | 39.6% | £1,003,802 | −0.111 |

Jamie gained +0.680 in relative lead over Sophie (approximate paired 95% interval +0.615 to +0.745) and +0.079 over Morgan (+0.037 to +0.120). The intervals use each seed’s average paired difference across the four line-ups. Jamie still finished below the richest rival on average in the larger lobbies. The local 95th-percentile trading decision took 1.94 ms.

Jamie keeps Sophie’s chance-card priority and opening forecasts. The final policy can sell a weakening position to fund a better purchase, preserve cash when the options look poor, and concentrate up to the legal cash and share limits when the expected return supports it. The performance results cover Classic games against the listed Hard NPCs. Frantic, Tech and human play may favour different settings.

## Reproduce the held-out games

From the repository root, using Node.js 22.18 or newer:

```sh
npm run --silent simulate:jamie --prefix stockmarket-ai -- 71000 48 sophie morgan jamie
```

The command emits one JSON record per game with final wealth, richest rival’s wealth, and the focus player’s sale, pass and decision counts. Timing varies with the host and concurrent work.
