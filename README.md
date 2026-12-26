# Deskflow | IT help desk lab

[![CI](https://github.com/ricotriwahyu/deskflow-helpdesk/actions/workflows/ci.yml/badge.svg)](https://github.com/ricotriwahyu/deskflow-helpdesk/actions/workflows/ci.yml)

An interactive service desk for practicing incident triage. Import TCP outages from [LinkPulse](https://github.com/ricotriwahyu/linkpulse-monitor), prioritize by time to resolution, escalate to a specialist and prepare a shift handover. The entire demo runs locally.

![Deskflow ticket queue with five fictional incidents, owners and SLA timers](dashboard.png)

## Try the demo

Download the repository as a ZIP, extract it, and open **index.html** in Chrome or Edge. No account, package install, or backend required. All sample names, devices, and incidents are fictional.

1. Filter by **Overdue**. Open the meeting-room Wi-Fi ticket and inspect its notes.
2. Select **Resolved**, record how connectivity was checked, then save. Switch to **Resolved** to see the missed deadline and activity history.
3. Add a laptop in **Assets**. Create a ticket for it and search by the asset ID.
4. Use **Reset demo** to restore the original five cases. This replaces local edits.

## Walkthrough: network outage to resolution

1. Open LinkPulse's `index.html`, click **Demo**, then **Export outages**. In Deskflow select **Import LinkPulse** and review the time and affected endpoint. Only accept the `linkpulse-outages.json` export, not a raw monitoring snapshot.
2. Click **Create tickets**, then select the **LinkPulse** filter. A high-priority L1 ticket shows the original observation times. Its four-hour service desk clock starts at import. Repeated files do not create another open ticket for the same service.
3. Read the troubleshooting guidance. Set **In progress**, supply an owner, select **L2** and write the handover note. Example: “File share unreachable from two workstations. Gateway reachable. Please verify the server service and network path.”
4. Open **Shift report**. Download the plain-text summary of active incidents, ownership, latest activity, overdue items and SLA outcomes. It includes the entire workspace regardless of the current filter.
5. Confirm recovery with the affected user and record the resolution before closing. Importing the original export after closure is ignored. A later, distinct outage can create a new ticket. Demo incidents are separate from real snapshot imports.

**Due soon** shows open work with an hour or less left. **Most urgent** sorts by deadline and puts resolved incidents last. Category-specific guidance is available for network, access, hardware, software and service failures. The L2 filter excludes resolved work.

## Workflow and data

- HTML, CSS and browser JavaScript. The workspace is stored under `deskflow.workspace.v1` in local storage. Use one tab at a time. File storage behavior depends on the browser; if storage is blocked, serve this folder on localhost instead.
- High, normal and low priorities target resolution in **4, 12 and 24 elapsed hours**. Reprioritization and reopening keep the original creation time. Resolving freezes the clock; reopening resumes it. Timers refresh every 30 seconds.
- In-progress and resolved tickets require an owner. Each closure requires a new resolution note. Ticket edits append timestamped changes to the activity history.
- This is a single-user practice environment. It does not authenticate technicians, send email, or synchronize across computers. Use fictional data only.

## Verification

The Chromium check covers overdue filtering, asset registration, persistence, closure rules, history, reopening, L2 escalation, invalid imports, repeated outages and report downloads. Set the optional `HANDOFF` environment variable to the absolute path of the file exported by LinkPulse's browser check for an end-to-end run. Otherwise the test uses a fictional fixture. Run from this folder with Node.js and Playwright available:

```sh
npm install --no-save --no-package-lock playwright
npx playwright install chromium
node check.cjs
```

Set `CAPTURE=1` to regenerate the screenshot. The test uses a disposable browser context. Built as an AI-assisted portfolio lab, with browser checks against the working interface.
