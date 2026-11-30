## Summary
<!-- Briefly describe what changed and link the related issue (e.g., Closes #1). -->

## Checklist
- [ ] Ran `npm run pack:extension` (if `dock.js` or `mesurer-bundle.js` changed) so `extension/` and `design-control-dock-extension.zip` are in sync
- [ ] Ran `npm run check` and `node --check scripts/publish-cws.mjs`
- [ ] Tested live editing, unified `Undo`, and `Reset` cleanly in Chromium (`npm test` when Playwright is available; no leftover `[data-dcd]` or style artifacts)
- [ ] Added attribution in `THIRD_PARTY_LICENSES.md` if adapting MIT-licensed code (e.g., `ibelick/mesurer`)
