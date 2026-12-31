# TECH RESCUE — Desktop Teaching Dashboard

A lightweight, zero-dependency desktop teaching dashboard designed for mobile phone repairing, chip-level electronics, and smartboard classroom presentations.

All **18 original HTML smartboard files** across **7 categories** are preserved **100% untouched** inside `materials/` and rendered inside an isolated iframe viewer.

## Features

- **5 Complete Global Themes** (switchable manually in Settings, persisted in LocalStorage):
  1. Midnight Black (Dark)
  2. Arctic Light (Light)
  3. Ocean Blue (Dark)
  4. Graphite Grey (Dark)
  5. Soft Sand (Light)
- **Category-Based Folder Colors**: Independent accent color per category, customizable from Settings.
- **TV Presentation Mode**: Hides sidebar and toolbar, maximizes the smartboard to full screen, and supports `Esc` exit.
- **Global Search (`Ctrl+K`)**: Instant search by title, category, or description with highlighting and keyboard navigation.
- **Favorites & Recently Opened**: Stored locally in the browser.
- **Browser Refresh & History**: Restores the last opened lesson via URL hash and LocalStorage.
- **GitHub Pages Ready**: Uses relative paths and a static `materials.json` catalog.

## Deploying to GitHub Pages

1. Create a new repository on GitHub (e.g., `tech-rescue-dashboard`).
2. Upload all files from the `Tech-Rescue/` folder (ensure `index.html` is at the repository root).
3. Go to **Repository Settings → Pages**.
4. Under **Source**, select **Deploy from a branch**, choose `main` and `/ (root)`, then click **Save**.
5. Open the published GitHub Pages URL in your browser, TV, or projector.

## Adding New HTML Files or Categories

1. Place your new HTML file (and any supporting assets) inside `materials/<YOUR CATEGORY>/`.
2. Open `materials.json` and add an entry under the matching category's `"files"` array (or add a new category object):

```json
{
  "id": "charging-04",
  "title": "USB-C CC Line Explained",
  "path": "materials/CHARGING SECTION/USB-C CC Line.html",
  "description": "Type-C configuration channel detection and fast charging negotiation."
}
```

3. Commit and push to GitHub. The dashboard will automatically display the new lesson.

## Keyboard Shortcuts

| Action | Shortcut |
|---|---|
| Open Global Search | `Ctrl + K` |
| Dashboard Home | `Ctrl + H` |
| Collapse / Expand Sidebar | `Ctrl + B` |
| Previous Lesson | `Alt + Left` |
| Next Lesson | `Alt + Right` |
| Browser Fullscreen | `F11` |
| Exit Presentation / Modal | `Esc` |
