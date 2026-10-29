# Proposal

## Why

The student's profile is only useful if it turns into a short, relevant list of programmes. The list must respect what the student can actually apply for (exam subjects, level), prefer nearby places, reflect interests and explain why each programme is suggested.

## What Changes

- Eligibility rule: a programme is suitable when the student's subjects satisfy every exam group.
- Ranking by proximity, interest match and (when available) admission chance.
- Respecting priorities: budget, dormitory, study form, tuition limit, relocation willingness.
- Explanations for each suggestion and guidance when nothing matches.

Out of scope: computing the chance itself (next change); until then, ranking works without it.

## Capabilities

### New Capabilities
- `program-recommendation`: eligibility, filtering and ranking of programmes for a given student profile, with explanations.

### Modified Capabilities

## Impact

- New endpoint that accepts profile parameters and returns ranked programmes, without storing the request.
- "Подбор" screen showing result cards.
