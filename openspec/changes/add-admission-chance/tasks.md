# Tasks

## 1. Calculation

- [ ] 1.1 Implement student-score calculation (best subject per group, achievement cap); verify unit tests for the 75-vs-60 group case and the 4-point achievement case.
- [ ] 1.2 Implement the weighted forecast with 0.7 decay; verify a test with scores 200, 210, 220 asserting the result lies between 205 and 220 and above 210.
- [ ] 1.3 Implement spread and probability with the 5-point minimum and the certificate scale; verify tests for equal-to-forecast (50 per cent), identical history (σ = 5) and certificate programmes.
- [ ] 1.4 Implement categories with configurable thresholds and the minimum-score and missing-score guards; verify tests for 82 per cent, 40 per cent boundary, below minimum and missing group.
- [ ] 1.5 Implement short-history behaviour (one year, none); verify tests that no percentage is produced.

## 2. Presentation

- [ ] 2.1 Build the shared chance component that always renders the disclaimer; verify a component test and a lint rule or test that no other component renders a chance without it.
- [ ] 2.2 Build the history chart with the student marker, places and provenance links; verify a component test with three years of data and a Playwright test of opening the chart from a result card.
- [ ] 2.3 Add category text labels in addition to colours; verify an automated contrast check and a test that the label exists in the category element.
- [ ] 2.4 Integrate chance categories into the ranking of recommendations; verify an API test that higher categories sort first.

## 3. Evaluation

- [ ] 3.1 Implement the backtest (forecast error and Brier/calibration table); verify it runs on a synthetic dataset with known answers and produces the expected numbers.
- [ ] 3.2 Run the backtest on the collected history and write `docs/model-evaluation.md`; verify the report states the number of programmes evaluated and the metrics.
- [ ] 3.3 Add the CI check that fails when the model parameters change without a refreshed report; verify by editing a parameter locally.
- [ ] 3.4 Decide from the report whether to keep the places coefficient at 0 and the normal distribution; verify the decision is recorded in the report.
