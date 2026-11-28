## Summary
<!-- Briefly describe what changed and link the related issue (e.g., Closes #1). -->

## Checklist
- [ ] Copied `dock.js` to `extension/dock.js` (if `dock.js` changed) and updated `design-control-dock-extension.zip` if packaging changed
- [ ] Ran `node --check dock.js extension/dock.js extension/background.js sync-server.mjs`
- [ ] Tested live editing, `Undo`, and `Reset` cleanly in Chrome/Comet (no leftover `[data-dcd]` or style artifacts)
- [ ] Added attribution if adapting MIT-licensed code (e.g., `ibelick/mesurer`)
