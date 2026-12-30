# Game economy and balance

All values are fictional taka. See [the rules](GAME_RULES.md) for settlement details. The configuration in `data.js` sets list prices to 400 + 50 × destination index (0–23). Base rent is now 22% of price. Level multipliers are 1, 1.7, 2.6, 3.7, 5 and 7. Sequential upgrades cost 35%, 40%, 45%, 50% and 55% of list. A separate house costs 40% and adds 55% of base rent. Completing a three-site group doubles rent until a site is sold or mortgaged. Promotion adds 25% to developed sites. A lap earns 800 less 24 per business level, capped at salary. Starting cash is 5,000.

Cash plus book value of sites and construction less mortgage principal gives net worth. A purchase at list leaves this unchanged. An auction discount immediately creates book equity. Cash rent moves once between two players. Issuing a mortgage creates matching principal. Interest is charged on redemption. Bank flows appear in the ledger. Portfolio acquisition cost in a swap equals book value surrendered plus cash paid net of cash received. Passes have no book value. Rental yield divides this owner's receipts by acquisition cost adjusted for construction at list cost. Yield is omitted for nonpositive investment. This is a gross return before upkeep and interest.

## Reproduction

On a clone containing commit `25bded2`, run `node tools/simulate.js 2000 baseline` then `npm run test:simulation`. The former extracts the original engine and data from Git into the ignored test directory. The latter runs 20,000 identical-policy matches plus 10,000 mixed-policy and 10,000 difficulty matches. The simulator writes JSON files under `test-output/`. All use default 20-round games with 2 through 6 seats. An independent seeded generator drives game events, another handles the opening draw and bot choices. Mixed seats cycle evenly through policies and use a separate seeded shuffle. Each outcome below measures actual position in the opening order. Exact shared wins receive fractional credit.

The reported historical duels (57.14% first) and four-player games (36.24% first) did not reproduce on this Git baseline. Larger old tables showed a clear first-to-last gap. Initial experiments on a development build tried a later-seat cash credit, spread starts, mandatory opening auctions and alternating direction. For six seats the observed first/last shares were respectively 17.3/18.6, 14.3/17.3, 21.2/14.5 and 18.2/15.7 percent (1,000 games each). These preliminary experiments used earlier policies and are separate from the release trials. Alternating direction retains equal cash, one starting point and voluntary auctions. Two players alternate normally.

## Opening position win percentages

Each old row uses 2,000 games and each new row 4,000. The last column gives the largest approximate individual 95% margin in percentage points in the row using 1.96 × √(p(1−p)/games). This is a descriptive comparison across different policies and mechanics. It cannot isolate a single rule or establish statistical equivalence.

| Build | Seats | First through last (%) | Max ± pp |
|---|---:|---|---:|
| Old | 2 | 48.05 / 51.95 | 2.19 |
| Old | 3 | 35.35 / 33 / 31.65 | 2.095 |
| Old | 4 | 26.5 / 24.95 / 25.9 / 22.65 | 1.934 |
| Old | 5 | 22.95 / 20.15 / 19.65 / 20.05 / 17.2 | 1.843 |
| Old | 6 | 21.5 / 17.95 / 18.9 / 15.2 / 14 / 12.45 | 1.801 |
| New | 2 | 49.675 / 50.325 | 1.549 |
| New | 3 | 32.8 / 33.5 / 33.7 | 1.465 |
| New | 4 | 26.225 / 24.575 / 24.125 / 25.075 | 1.363 |
| New | 5 | 20.525 / 20.875 / 19.75 / 18.925 / 19.925 | 1.259 |
| New | 6 | 16.7 / 18.575 / 15.9 / 16.45 / 17.15 / 15.225 | 1.205 |

## Financial pressure and duration

Duration is mean rounds and rolls. Wealth and sites are final means per seat including insolvent players. Loss is the percentage of matches with at least one bankruptcy. Decisions count rolls with a purchase, traffic, transport, auction, trade, debt decision or selected development or investment. This proxy includes some unaffordable options and misses decisions to defer construction. Liquidations count sale and mortgage actions including partial disposals per game. Rents are actual transfer percentiles. Gini measures within-match net worth inequality averaged over games.

| Build | Seats | Rounds | Rolls | Loss % | Wealth | Sites | Decisions % | Liquidations | Rent P10/50/90 | Gini |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|---:|
| Old | 2 | 20 | 39.522 | 0 | 10398.904 | 7.185 | 81.582 | 0.638 | 128/216/664 | 0.073 |
| Old | 3 | 20 | 59.289 | 0 | 9579.933 | 6.274 | 75.662 | 1.931 | 136/224/680 | 0.117 |
| Old | 4 | 20 | 79.117 | 0 | 8731.381 | 5.261 | 71.948 | 3.455 | 144/232/725 | 0.138 |
| Old | 5 | 20 | 99.01 | 0.15 | 8083.029 | 4.423 | 69.56 | 5.255 | 144/245/785 | 0.157 |
| Old | 6 | 20 | 118.884 | 0.55 | 7657.82 | 3.769 | 67.847 | 7.329 | 149/270/846 | 0.18 |
| New | 2 | 20 | 39.78 | 0 | 10023.097 | 7.809 | 72.49 | 0.367 | 153/264/624 | 0.07 |
| New | 3 | 20 | 59.626 | 0.025 | 8606.733 | 6.398 | 66.077 | 1.298 | 154/275/658 | 0.109 |
| New | 4 | 20 | 79.493 | 0.2 | 7752.021 | 5.28 | 63.317 | 2.458 | 165/286/747 | 0.133 |
| New | 5 | 20 | 99.38 | 1.125 | 7297.9 | 4.429 | 62.348 | 3.704 | 176/307/855 | 0.163 |
| New | 6 | 20 | 119.277 | 4.325 | 7084.431 | 3.759 | 62.165 | 5.129 | 187/319/977 | 0.204 |

## Policy win rates per entry (%)

| Policy | 2 | 3 | 4 | 5 | 6 |
|---|---:|---:|---:|---:|---:|
| conservative | 45.5 | 27.0 | 20.7 | 12.6 | 13.2 |
| aggressive | 65.9 | 44.8 | 28.7 | 19.0 | 13.8 |
| random | 36.5 | 35.2 | 24.6 | 17.4 | 12.2 |
| balanced | 61.7 | 34.5 | 24.6 | 18.0 | 13.3 |
| upgrade | 37.1 | 23.5 | 24.4 | 26.4 | 25.2 |
| group | 66.5 | 50.2 | 30.0 | 22.7 | 13.7 |
| income | 36.7 | 18.1 | 22.1 | 23.9 | 25.2 |
| Easy | 30.3 | 27.6 | 16.3 | 8.2 | 5.5 |
| Medium | 56.6 | 34.9 | 26.7 | 21.4 | 16.4 |
| Hard | 63.1 | 37.5 | 32.0 | 30.4 | 28.1 |

The seven strategy rows share a medium base policy. Conservative holds more cash, aggressive holds less, random varies prices it can afford through its reserve and sometimes passes, balanced defers builds for liquidity, upgrade limits its holdings and prioritizes rent per cost, group seeks matching sites and income favors absolute rent gain. The last three rows are a separate difficulty experiment. Easy limits purchases and bids. Medium seeks groups, trades and preserves cash for purchases. Hard weighs two-dice landing probabilities, rival group completion and wealth, nearby rent, liquidity and late-round construction returns. All use the same legal actions. An earlier three-seat trial found medium bots spent too much on building. Keeping more cash available improved their performance.

**Remaining trade-offs.** Six-seat first-to-last spread fell from 9.05 to 1.475 points, but the second position still won 18.575%. The tighter cash policy reduces the decision proxy. Small classic tables rarely go bankrupt. Large tables favor development while early group completion and aggressive buying work well at smaller tables. The cheap uncontested auction at two seats creates a strong incentive to buy. Future trials should vary the opening bid, test other round limits and compare with human decisions. No rules target a required number of bankruptcies.
