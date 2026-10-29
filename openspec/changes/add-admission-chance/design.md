# Design

## Context

Inputs: the student's per-subject scores and achievements (request parameters, not stored), the programme's exam groups, and `admission_stats` history. See proposal.md for motivation. The "passing score" is the lowest score among those admitted to a budget place under the general competition; it is an imperfect proxy for the real threshold of a coming year.

## Goals / Non-Goals

**Goals:**
- An estimate that can be explained in one sentence on the project defence and checked against history.
- Conservative presentation: categories first, percentage only with enough data.

**Non-Goals:**
- Modelling individual applicant behaviour, competition waves, priorities or targeted quotas.

## Decisions

- **Forecast:** `F = Σ w_k·s_k / Σ w_k` over up to the last 5 years, with weights `w = 0.7^age` (age 0 = newest). Alternative: linear trend. Rejected for now: with 3-5 noisy points a trend overfits; revisit if the backtest shows a gain.
- **Spread:** `σ = max(std(s), σ_min)` with `σ_min = 5` points for exam sums (scaled to `0.1` for certificate averages on the 3.0-5.0 scale).
- **Probability:** `P = Φ((x − F) / σ)` where `x` is the student's score and `Φ` the standard normal CDF, implemented with `math.erf` (no new dependency).
- **Places adjustment:** a coefficient `β` for the change in budget places is part of the model but **fixed at 0** until the backtest demonstrates an improvement. Reason: avoiding an invented relationship.
- **Categories:** `P > 0.75` high; `0.40 ≤ P ≤ 0.75` medium; `P < 0.40` low. Thresholds in configuration.
- **Backtest method:** for each programme and year `t` with at least three earlier years, forecast from `t-3..t-1`; report mean absolute error of `F` against the actual passing score. Calibration: for scores `x` on a grid around the actual value, the hypothetical outcome is `x ≥ actual`; compute the Brier score of `P(x)` against these outcomes and a reliability table by decile. Report stored in `docs/model-evaluation.md` and produced by `python -m chance.evaluate`; CI compares the report's hash input (model parameters) to detect staleness.
- **Where it runs:** pure Python function in the API (`chance.py`), also unit-tested with fixed fixtures; the front-end only renders results.
- **Wording:** all user text in Russian is centralised so that the disclaimer cannot be omitted by a single screen (a shared component renders chance + disclaimer together).

## Risks / Trade-offs

- [Passing score is volatile and shifts with demand] → uncertainty term, categories, disclaimer, "low data" fallbacks.
- [Normal assumption is crude] → backtest calibration table; replace with an empirical distribution if calibration is poor.
- [Students over-trust a percentage] → category and wording are primary; percentage hidden for short history.
- [Targeted quotas and special categories ignored] → stated in the disclaimer and on the about page.

## Open Questions

- Whether to expose the percentage numerically or only the category after the first user test (does not change the model or the data).
