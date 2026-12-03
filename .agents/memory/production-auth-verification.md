---
name: Production authentication verification
description: Why sign-in regression tests must exercise the production build independently of the development preview.
---
Exercise logged-out startup using an actual production build, not only source assertions or the development preview. Facepop has no preview-session API route, so do not add a sample-account startup request or preview-login control. Confirm that normal password sign-in remains available without a preview request.

**Why:** A development-only startup request to the missing preview-session route displayed “Not found” on the sign-in screen, while password sign-in uses a separate endpoint.

**How to apply:** Check startup network requests and the displayed sign-in error state in both development and production builds. An API health check alone does not verify sign-in.
