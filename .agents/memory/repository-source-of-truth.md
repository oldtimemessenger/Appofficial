---
name: Repository source of truth
description: Which GitHub repository is authoritative for application code and future changes.
---

Use `oldtimemessenger/Facepop` as the source of truth for the application. Future code changes should target Facepop, not `oldtimemessenger/Appofficial`.

**Why:** the user explicitly corrected the repository and said Facepop is the app source of truth.

**How to apply:** Base future application work on Facepop's `main` branch. When syncing this project, include all pending changes and target Facepop, not Appofficial.
