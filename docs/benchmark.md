# Redis analytics benchmark

Node v24.24.0 on darwin arm64. The 2026 viewer account held 673 transactions.

| Cache state | Mean ms | Median ms | P95 ms |
|---|---:|---:|---:|
| MISS | 7.54 | 7.61 | 9.28 |
| HIT | 2.91 | 2.84 | 3.73 |

Mean latency reduction with a hit was 61.4%.

Run `npm run benchmark` from the repository root after seeding. Each pair clears only this run’s private Redis keys, then requests the same yearly analytics twice. The first two pairs warm up the app. The next 20 pairs give 20 misses and 20 hits, a 50% hit ratio by design. This says nothing about the hit rate of real users.

Timing includes local Supertest HTTP overhead, JWT verification, PostgreSQL checks and JSON parsing. A miss includes cache population. P95 uses nearest rank. The script checks every response for matching data and cache status. Results depend on hardware and concurrent load.

The finance integration test separately verifies that creating, editing and deleting transactions invalidate cached analytics.

## Raw samples in milliseconds

MISS — 8.112, 9.282, 8.758, 7.885, 7.513, 7.707, 7.845, 8.027, 9.449, 8.357, 8.099, 6.783, 6.780, 6.583, 6.775, 6.978, 6.332, 6.708, 6.212, 6.559

HIT — 3.356, 3.325, 3.728, 2.910, 2.898, 2.620, 4.169, 3.188, 2.935, 2.776, 2.790, 2.529, 2.496, 3.053, 2.454, 2.547, 2.536, 2.317, 2.912, 2.610
