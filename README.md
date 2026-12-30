# Identifiable

A frontend-only Next.js workspace for a fictional organisation, Forma Studio. The app opens directly as Olivia Bennett, a workspace admin. All names, projects and business results are illustrative.

## Run locally

Use Node.js 22 or 24 LTS with npm.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). No environment variables, API credentials or database are required. Production uses `npm run build` followed by `npm start`. The app uses one static page and hash navigation. No custom routes or rewrite rules are required.

## Deploy later

Import the project root into Vercel and select the Next.js preset. Keep the default build command and output directory. Include the lockfile, app and public directories. No external connections are required at runtime. See [Next.js deployment on Vercel](https://nextjs.org/learn/pages-router/deploying-nextjs-app-deploy).

## A walkthrough for a product review

Start with **Inbox → Watch demo** for an 81-second narrated product film. The movie is served locally from `public/Identifiable-Demo.mp4`. Use the chapters to jump to a specific step. A separate English subtitle track is included.

### Try the checkout incident

Open Inbox and select **Checkout success dropped**. The sample rate falls from 98% to 72%. Read the Slack reports and choose **Create Jira ticket**. Assign the ticket to Ethan Park, choose High priority, and create it. Edit the team update if needed, post it to the simulated thread, then choose **Check recovery → Save result**. Open the result in Insights or the project’s Memory tab. No messages or tickets leave the browser. If a connection was disabled in an existing profile, a workspace admin can enable it through Integrations. Two additional alerts let a team practise the same flow.

### Personalise the workspace

Use the sliders button in the header or **Settings → Customise workspace**. Each demo profile remembers theme, text size, row spacing, motion preference, sidebar size and overview sections on this device. Drag the sidebar edge or use the arrow keys while it has focus. Double-click the edge to restore the default width. Reset appearance leaves project data intact.

### Explore project delivery

1. Ask **What projects are at risk?** on Overview. Inspect the linked project records and the task waiting on wireframes. Rate the response, then check Insights.
2. Choose **Create → New project**. Add a lead, stakeholder, deadline and team. In Briefs, add a short intake such as “Design a pilot survey. Invite twelve pilot teams. Review the responses.”
3. Open **Analyse brief**. Edit suggestions, choose an assignee and set a due date. Create the selected tasks.
4. Open a task. Set a dependency on another task and save. Complete that prerequisite, reopen the original and generate a draft. Edit it and submit for approval.
5. In Approvals, inspect the original draft and its context. Request changes with a reason. Resubmit an edited output and approve it. Compare the two decisions and open the project's Memory tab.
6. Record an outcome with a baseline of 20, a target of 40 and an observed value of 35. Add a lesson. Insights shows progress towards the target, and Memory retains the lesson.
7. Switch profiles using the lower left account control to explore member permissions. Return to Olivia for admin controls. Retry the failed SharePoint sync to see a sample import and audit entry.
8. Search with Ctrl/Command + K. Download local data or restore the original sample in Settings.

## Scope and limits

- State lives in localStorage on the current origin. A fresh browser gets fresh sample data. There is no shared session, server sync, conflict resolution or authentication. Use one tab for edits. Resetting or clearing storage removes local changes.
- Roles, private notes, notifications, connector status and activity records demonstrate product behaviour. They provide no security boundary or immutable audit guarantee. Admin exports include all local data. Use fictional information only.
- Insighto matches keywords against structured data. AlignIQ applies risk rules. Brief Analyst splits sentences into editable task suggestions. Draft Assistant uses a local template. No model, email, webhook, OAuth request or external action runs.
- Dashboard counts are computed from records. The trend illustrations and prior-week comparison values are sample history. Progress is completed tasks divided by all project tasks. Health is reported by the project lead. Outcome progress is the change from baseline divided by the target change, including lower-is-better metrics.
- The reference architecture and engineering readiness checklist in the kickoff document are context. This project makes no claim about deployment, tenant isolation, performance, backend services or enterprise integration readiness.

## Verification

Run `npm run typecheck` and `npm run build`. With the app running on port 3000, run `node scripts/test.cjs 3000`. The Playwright script uses a fresh temporary browser context and defaults to installed Microsoft Edge. Set BROWSER_CHANNEL to chrome for installed Google Chrome. The test creates its own browser-local demo records. No existing browser profile is modified.

See [design and product research](RESEARCH.md) for decisions and references. Fonts come from Fontsource. Profile photos come from [Random User](https://randomuser.me/documentation). The landscape is an original procedural illustration generated by `scripts/landscape.cjs` and delivered as a local WebP.

