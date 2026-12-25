# Invalid runs 0353-0388 (2026-12-02)

Requested profile `unattended-free`; the trial driver did not recognise the name and silently fell back to `trial`
(10 requests / 60k tokens / 10 min, without the unattended or repair settings). These 36 runs do not measure the intended condition and
are excluded from every baseline. Fixed in the driver and the runner (unknown profiles now stop with an error); rerun as 0392 onwards.
