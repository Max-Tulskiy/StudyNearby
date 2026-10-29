# Proposal

## Why

Students ask the question that matters most: "With my scores, can I get in?" Passing scores of previous years answer it only if someone does the arithmetic. The service shows several years of passing scores per programme and an honest, explainable estimate of the chance this year, never a promise.

## What Changes

- Compute the student's score (exams plus achievements) and check minimum subject scores.
- Forecast this year's passing score from earlier years and convert the gap into a chance category and, when history is long enough, a percentage.
- Show history charts with the student's position.
- Evaluate the model on past years (backtest) and keep the evaluation report in the repository.

Out of scope: guarantees, competition-list tracking, per-applicant data.

## Capabilities

### New Capabilities
- `admission-chance`: scoring, forecasting, chance categories, history display, disclaimers and model evaluation.

### Modified Capabilities

## Impact

- New calculation module (backend) and result components (front-end).
- Feeds the ranking in `program-recommendation`.
- Evaluation script and report.
