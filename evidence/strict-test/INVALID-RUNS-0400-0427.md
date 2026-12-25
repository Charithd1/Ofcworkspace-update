# Invalid runs 0400-0427 (2026-12-02, profile unattended-free)

From run 0400 the provider answered every request with HTTP 429 (OpenRouter's daily request limit for `:free` models was used up by
the day's ~70 trial runs); the broker then refused further requests as `provider-rate-limited` and each run ended after 3 charged
requests without doing any work. These runs measure the provider quota, not the product, and are excluded. Valid unattended-free runs
of that day: 0392-0398 (plus the by-design BLOCKED HOS-08 0399 and HOS-11 0402). The rest are rerun after the daily reset.
