# Proposal

## Why

With institutions imported and the user's location known, students need to see them: browse, search, filter and open details, with the nearest options first. This is the first change that gives users a usable product.

## What Changes

- Catalog of institutions ordered by proximity, with a scope switch (my region / nearby / all Russia).
- Filters, typo-tolerant search, shareable filter URLs.
- Institution page and programme page, including data-completeness and provenance indicators.
- Advice articles "Как не ошибиться с выбором" as simple readable content.

Out of scope: personalised recommendations and admission chances, comparison, map.

## Capabilities

### New Capabilities
- `institution-catalog`: listing, searching, filtering and viewing institutions and programmes.
- `guidance-content`: short advice articles on choosing where to study.

### Modified Capabilities

## Impact

- Public read API (`/api/institutions`, `/api/programs`, reference lists).
- Main catalog, institution and article pages in the front-end.
- Uses geography (ordering) and location (user city) and provenance (freshness badges).
