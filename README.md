# TECH RESCUE — Desktop Teaching Dashboard (Upgraded)

An upgraded, GitHub Pages-ready desktop teaching dashboard built on top of the existing **TECH RESCUE** project while keeping all **18 original HTML smartboard files** byte-for-byte untouched inside `materials/`.

## What's New in This Upgrade

- **User Profile Management (`js/profile.js`)**: Upload/change/remove profile photo, edit contact & bio details, stored locally in IndexedDB with explicit local-only privacy notice.
- **Keyboard Shortcut Manager (`js/shortcuts.js`)**: Add, rebind, enable/disable, search, and reset shortcuts with conflict detection. Never overrides keys inside the iframe.
- **Dashboard Editor (`js/dashboard-editor.js`)**: Customize hero badge/heading/description, toggle section visibility, and add/remove custom cards.
- **App Branding (`js/branding.js`)**: Upload/remove logo and favicon, customize app name, subtitle, and browser tab title with live preview.
- **File Manager (`js/file-manager.js`)**: Drag-and-drop or multi-file upload into IndexedDB, rename, download, and preview (images, PDF, text/code; safe fallback for unsupported formats).
- **Folder Manager (`js/folder-manager.js`)**: Create, rename, color-code (independent of global themes), and delete custom folders.
- **Recycle Bin (`js/recycle-bin.js`)**: Soft-delete files, folders, notes, cards, and shortcuts with restore and permanent-delete confirmations.
- **Personal Notepad (`js/notepad.js`)**: Rich-text formatting, pinning, category/folder tagging, and TXT/HTML export.
- **Storage Manager (`js/storage-manager.js`)**: Counts, sizes, and browser storage quota estimate.
- **Recent Activity (`js/activity.js`)**: Timestamped audit trail and toast notifications.
- **Backup, Restore & GitHub Sync (`js/backup-restore.js`, `js/github-sync.js`)**: Export/import JSON backup bundles, export `materials-updated.json`, and configure optional GitHub repository metadata without storing PATs in browser code.

## GitHub Pages Deployment

1. Extract `Tech-Rescue-Upgraded.zip` and upload the contents of `Tech-Rescue-Upgraded/` to the root of your GitHub repository.
2. Enable **GitHub Pages** in **Settings → Pages** (Branch: `main`, Folder: `/ (root)`).
3. Remember that GitHub Pages is static hosting: local IndexedDB/LocalStorage edits are not auto-pushed to GitHub. Export your backup/config bundle to commit changes manually, or use a backend/GitHub App for automated commits.
