---
name: Production authentication verification
description: Why sign-in regression tests must exercise the production build independently of the development preview.
---
Exercise logged-out startup using an actual production build, not only source assertions or the development preview. Confirm that no sample-account request is sent before a user signs in.

**Why:** The development preview intentionally signs into a sample account. An unguarded startup request survived production publishing and displayed the missing preview endpoint's error on the real sign-in page even though the real password sign-in endpoint was healthy.

**How to apply:** Retain development-only sample access without enabling it in production. Check startup network requests and the displayed sign-in error state; an API health check alone does not verify sign-in.
