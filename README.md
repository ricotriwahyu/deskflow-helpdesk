# Deskflow | IT help desk lab

An interactive service desk for practicing incident triage. A technician can connect a reported problem to an asset, assign an owner, document the fix, and see whether the ticket met its resolution target.

![Deskflow ticket queue with five fictional incidents, owners and SLA timers](dashboard.png)

## Try the demo

Download the repository as a ZIP, extract it, and open **index.html** in Chrome or Edge. No account, package install, or backend required. All sample names, devices, and incidents are fictional.

1. Filter by **Overdue**. Open the meeting-room Wi-Fi ticket and inspect its notes.
2. Select **Resolved**, record how connectivity was checked, then save. Switch to **Resolved** to see the missed deadline and activity history.
3. Add a laptop in **Assets**. Create a ticket for it and search by the asset ID.
4. Use **Reset demo** to restore the original five cases. This replaces local edits.

## Workflow and data

- HTML, CSS and browser JavaScript. The workspace is stored under `deskflow.workspace.v1` in local storage. Use one tab at a time. File storage behavior depends on the browser; if storage is blocked, serve this folder on localhost instead.
- High, normal and low priorities target resolution in **4, 12 and 24 elapsed hours**. Reprioritization and reopening keep the original creation time. Resolving freezes the clock; reopening resumes it. Timers refresh every 30 seconds.
- In-progress and resolved tickets require an owner. Each closure requires a new resolution note. Ticket edits append timestamped changes to the activity history.
- This is a single-user practice environment. It does not authenticate technicians, send email, or synchronize across computers. Use fictional data only.

## Verification

The Chromium check covers overdue filtering, asset registration, persistence after reload, required owner and resolution notes, history and reopening. Run from this folder with Node.js and Playwright available:

```sh
npm install --no-save --no-package-lock playwright
npx playwright install chromium
node check.cjs
```

Set `CAPTURE=1` to regenerate the screenshot. The test uses a disposable browser context. Built as an AI-assisted portfolio lab, with browser checks against the working interface.
