# Ninewells OT Claim Manager

Employee overtime claim sheets with automatic hour calculation and an A4 print layout that follows the Ninewells Hospital "Employee Overtime Claim Form".

## Features
- Pick a year and month, and every day (01 to 28/30/31) is generated.
- Actual working hours are calculated for you, including shifts that finish after midnight. Totals can pass 24 hours (for example 398:25).
- Type an out time as `10` or `10pm`: AM/PM is chosen from the roster. 24-hour times like `22:00` are always taken exactly.
- Duty presets (7-19, 10-22, 7-4, 13-22, 19-7, DO) fill a row and move to the next day.
- Sheet history: open, duplicate, delete (with undo) any month. Autosaves in the browser.
- Backup and restore as a JSON file.
- Print or save as PDF on A4. Works on phones, with an A4 preview.

## Run locally
Open `index.html` in a browser. No install or build step.

## Tests
```
node tests/time.test.js
```

## Publish with GitHub Pages
1. Create a public repository and upload these files to the `main` branch.
2. Settings, Pages, Build and deployment: Deploy from a branch, `main`, `/ (root)`, Save.
3. The site goes live at `https://USERNAME.github.io/REPOSITORY/`.

## Notes
- Data is stored in each person's own browser (localStorage). Nothing is sent to a server.
- Pages that share one `github.io` address also share browser storage, so keys are prefixed with `ninewells_ot_v1_`.
- Printing: choose A4, margins None, and turn off headers and footers.
