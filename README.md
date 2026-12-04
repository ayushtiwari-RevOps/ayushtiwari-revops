# Hi, I'm Ayush

I work on MIS and automation for sales and hiring teams. I take Google Sheets that people update by hand and turn them into dashboards that update themselves and send their own reports. Below are five case studies, each with a demo you can click through.

## Operations dashboards: five case studies

These are interactive recreations of the MIS dashboards and automations I built for sales, recruitment and campus-delivery teams. Each one started as a team updating Google Sheets by hand and ended as a live view that also sends its own reports.

**Live demos:** https://ayushtiwari-revops.github.io/ayushtiwari-revops/

> All people, companies, clients, targets, rates and amounts are fictional, generated from a fixed seed in `assets/js/data.js`. No employer data, code or branding is included. The business rules are real in shape, but every threshold and figure has been changed.

| | The problem | What I built | The result |
|---|---|---|---|
| **[Command Deck](command-deck/index.html)** | The business head ran four businesses from four dashboards and several sheets. Numbers didn't always agree, so his time went on finding figures instead of acting on them. | One flip card per team, with the headline number on the front and the breakdown on the back. Rules pick out three things to look at each morning. | One link replaces the round of dashboards. Every card matches its source dashboard exactly, so nobody argues about whose number is right. |
| **[Sales Brain](sales-brain/index.html)** | Two sales businesses tracked deals and meetings in separate team sheets. Meetings were credited to whoever booked them, internal reviews counted as client meetings, and the team total counted a three-person meeting three times. | A single dashboard with a toggle between the two businesses. Enterprise account executives are measured against their own monthly commitments, recruitment sales on meetings held, and every meeting counts once, credited to the people who actually attended. | Leadership sees both sales teams in one place, with meeting counts they trust. The weighted forecast shows by mid-month who will miss their commitment. |
| **[Revenue Arena](revenue-arena/index.html)** | Six team leads each kept their own revenue sheet and updated it by hand after every payment. Reps couldn't see where they stood, and incentives and leaderboards were rebuilt by hand every cycle. | A live leaderboard that pulls payments from the CRM. It converts them to GST-exclusive revenue and ranks reps against cycle targets with a pace line. It also calculates incentives and sends the team's routine reports by itself. | Payments appear on the leaderboard without anyone updating a sheet. Daily chat posts and end-of-cycle performance mails now go out automatically. |
| **[Talent Radar](talent-radar/index.html)** | Each delivery lead tracked daily activity, interviews and placements in separate sheets. Nobody could see gross profit against target until the month ended, and recruiters never saw their own numbers. | A dashboard showing each pod's gross profit against target, the hiring funnel and per-recruiter scorecards. Incentive rules run for each hiring model, and every recruiter gets a weekly PDF scorecard by email. | Leads see their pod live and the business head sees all pods side by side. Every recruiter now gets their own numbers, including the gap to target, every Monday without anyone compiling them. |
| **[Delivery Desk](delivery-desk/index.html)** | About 15 interns called colleges every day for employer campaigns, but nobody could see how many calls were made. Leads were split up by hand, and there was no way to check that missed calls were followed up. | A CRM that checks uploads against a template and removes duplicates, then assigns leads round robin. It logs every dial against a campaign and confirms each unanswered call got a follow-up email. Leads can add and remove interns without ops. | The team lead and the VP see dials, connects and registrations for every intern each day. Lead assignment and intern changes no longer need ops. |

---

## Command Deck

*One page that gives the business head every team's numbers.* · [Live demo](command-deck/index.html) · [Case study in the demo](command-deck/index.html#case)

**Context.** The business head oversees SMB sales, enterprise sales, recruitment delivery and campus delivery. Each team got its own dashboard as it was automated. That fixed each team, but left the person above all four of them with the problem.

**What was going wrong**
- Getting a monthly picture meant opening four dashboards and two sheets, each with its own layout and filters.
- The same metric sometimes showed different values in different places, because each view calculated it its own way.
- Each dashboard was built for a team's daily work, so it went into far more detail than a leader needs at a glance.

**Who uses it**
- **Business head:** Am I on track this month, and where should I step in today?
- **Team heads (indirectly):** Their card shows exactly what their own dashboard shows, so there's no second version of their numbers.

**What I built**
- A deck of four cards, one per business. The front shows a single headline number, a pace bar and a verdict: ahead, slightly behind or behind.
- Flipping a card shows the breakdown, such as Sales against account management, the split by team or by pod, the enterprise pipeline, the funnel, and today's activity on the floor.
- A small rules engine writes "today's three things". These are the biggest gap to pace, the pod furthest behind, and any process risk such as unsent follow-ups.

**Rules agreed with the team before building**
- Each card reads from the same data layer as its source dashboard, so its numbers must match that dashboard exactly.
- Revenue is shown for the whole month, not by sales cycle. Leaders think in months, while teams think in cycles.
- Cards show a summary, not every detail. If a figure doesn't change a decision, it stays in the source dashboard.

**How data flows:** Source dashboards' data → Shared data layer → Card summaries → Rules for the three things → One page

**Result**
- Replaced a daily round of dashboards and sheets with a single link.
- Every number traces back to a source dashboard, so a figure is never questioned twice.
- Adding a team means adding a card, not building another dashboard.

**What's next:** A forecast view for the business head only; Cards for the content QA and learning teams.

**Built with:** Google Apps Script, HTML Service, Shared data layer

---

## Sales Brain

*One sales view across enterprise sales and recruitment sales.* · [Live demo](sales-brain/index.html) · [Case study in the demo](sales-brain/index.html#case)

**Context.** The business head runs two sales motions. About ten enterprise account executives sell large hiring and branding deals, and a small recruitment-sales team books meetings with hiring managers. Each team kept its own tracker, with its own idea of what counts.

**What was going wrong**
- Enterprise performance was measured against a top-down target. Account executives felt more accountable to the commitment they set themselves each month.
- A meeting was credited to whoever booked it, even if a colleague ran it. Internal reviews and one-to-ones were counted as client meetings.
- Team totals double-counted any meeting attended by more than one account executive.
- There was no forward view, so a missed commitment only showed up at month end.

**Who uses it**
- **Business head:** Are both sales teams on track, and who is going to miss their commitment?
- **Enterprise sales head:** Which deals are stuck, and who needs help this week?
- **Recruitment sales head:** Is the team holding enough meetings, and are the new joiners ramping up?

**What I built**
- An overview with a business toggle. Enterprise shows commitment, won revenue, gap, open pipeline and meetings held for each account executive. Recruitment shows meetings against target, with a lower target for new joiners.
- A pipeline board by stage, showing open and weighted value and the win rate.
- A transparent meeting-count rule, with a worked example on the page so anyone can check it.
- A forecast for the business head only: won revenue plus stage-weighted pipeline for each account executive, compared with their commitment.

**Rules agreed with the team before building**
- Only completed client meetings count. No-shows, reschedules, cancellations and internal meetings are excluded.
- Credit goes to everyone who owned or attended the meeting, but the team total counts each meeting once.
- Enterprise is measured against each account executive's monthly commitment. Recruitment sales has a meeting target only.
- The forecast weights open deals by stage: Discovery 20%, Proposal 45% and Negotiation 70%.

**How data flows:** Team trackers and CRM export → Apps Script consolidation → Meeting de-duplication → Web dashboard with role views → Command Deck card

**Result**
- Both sales teams in one view, behind a single toggle.
- Meeting counts are now credited to who attended, with no internal meetings and no double counting. The worked example settles disagreements.
- Commitment risk shows up by mid-month through the forecast, not at month end.

**What's next:** Pulling meeting data straight from the calendar instead of the tracker; A deal-ageing alert for stuck opportunities.

**Built with:** Google Apps Script, Google Sheets, CRM export, HTML Service

---

## Revenue Arena

*A revenue leaderboard for a sales and account management floor of about 60 people.* · [Live demo](revenue-arena/index.html) · [Case study in the demo](revenue-arena/index.html#case)

**Context.** An inside-sales floor sells hiring plans to small businesses. It has three sales teams on 15-day cycles and two account management teams on monthly targets. Payments are recorded in the CRM, but performance was tracked in Google Sheets.

**What was going wrong**
- Each team lead kept a separate sheet with its own formulas, and updated it by hand every time a payment landed.
- Payments come in GST-inclusive and are often logged under the team lead's name. That led to disputes over which rep should get credit.
- Reps only found out where they stood when a team lead shared a screenshot.
- Leaderboards, incentive sheets and performance follow-ups were rebuilt by hand at the end of every cycle, so underperformance was spotted late.

**Who uses it**
- **Sales rep:** Where do I rank, how far am I from target, and what will my incentive be?
- **Team lead:** How is my team doing against target? Can I log a payment the CRM missed?
- **Manager or ops:** Who closed the cycle below the bar, and who needs a performance improvement plan?
- **Business head:** A whole-month view, through the Command Deck.

**What I built**
- A scheduled sync pulls payment activity from the CRM's API, converts it to GST-exclusive revenue and attributes it to the right rep and cycle.
- The leaderboard draws each rep as a lane, with a pace marker showing where they should be today. It has separate views for team leads, account management and activity.
- Team leads can log a payment the sync missed through a form, with an audit tag. The leaderboard updates right away.
- Incentive slabs are calculated for each rep. At 1, 3 and 4 PM, the dashboard posts phone metrics, pipeline and revenue updates to the team's chat space.
- When a cycle closes, rules draft low-performance and improvement-plan mails with the right people in cc.

**Rules agreed with the team before building**
- Revenue is always GST-exclusive: the payment amount divided by 1.18.
- Sales targets run on 15-day cycles (1st to 15th, 16th to month end). Account management targets are monthly and updated daily.
- A payment logged by hand is tagged as manual, so it can be checked against the CRM's monthly total.
- A performance mail is triggered when the last completed cycle closes below the threshold. An improvement plan is triggered when 2 of the last 3 cycles do.

**How data flows:** CRM API → Apps Script sync, every hour → Sheets model (cycles, GST, slabs) → Web dashboard → Chat posts and mails

**Result**
- Replaced six team leads' manual revenue sheets with one source of truth.
- Payments show on the leaderboard without anyone touching a sheet. Manual entries are only needed for the payments the sync misses.
- Three chat updates a day and end-of-cycle performance mails now send themselves.
- Rolled out to the whole floor of about 60 people.

**What's next:** A sales coach view with weekly trends and pipeline-generation trends; An AI call auditor that scores call recordings against the sales playbook.

**Built with:** LeadSquared API, Google Apps Script, Google Sheets, Google Chat webhooks

---

## Talent Radar

*Delivery tracking for a tech recruitment business with permanent-hiring and staffing pods.* · [Live demo](talent-radar/index.html) · [Case study in the demo](talent-radar/index.html#case)

**Context.** A tech recruitment business runs two models. Permanent hiring earns gross profit (GP) per placement. Staffing is measured in joiners, and includes a high-volume bulk account. There are three pods of about 23 recruiters, each run by a delivery lead.

**What was going wrong**
- Daily activity, interviews and placements sat in separate sheets for each lead, in different formats.
- GP against target was only clear at month end, which was too late to change the result.
- Recruiters had no view of their own gross profit or their gap to target, only of their activity.
- Incentive rules differ for permanent hiring, staffing and the bulk account, and they were calculated by hand.
- Weekly numbers changed after the fact when someone back-filled a sheet.

**Who uses it**
- **Recruiter (no login):** What did I do this week, how far am I from target, and where will I land at this pace?
- **Delivery lead:** How is my pod doing, and who needs help this week?
- **Business head:** Which pod is behind, and what is the quarter looking like?

**What I built**
- The pod overview shows a radar ring for each pod with a pace marker, plus a hiring funnel and an eight-week activity trend.
- The recruiter scorecard can be filtered by permanent hiring or staffing. Selecting a recruiter opens their weekly mail.
- The incentive tracker applies separate rules to each model, and a what-if calculator shows what one more placement is worth.
- Time-driven triggers send weekly PDF scorecards to every recruiter, and weekly and monthly summaries to each lead.

**Rules agreed with the team before building**
- GP counts in the month it's recorded in the placement snapshot, not the month the candidate joins.
- Trackers lock every Saturday night, so weekly numbers can't change afterwards. Only leads can edit after the lock.
- Interview counts come from the interview tracker, not the daily activity report.
- Team targets are fixed and are not the sum of recruiter targets. On the bulk account, several active joiners count as one.

**How data flows:** Daily activity, interview and placement sheets → Apps Script consolidation → Weekly lock → Web dashboard → PDF mailers

**Result**
- Live as a web app. The first automatic weekly mail went out two weeks after kickoff.
- Recruiters now get their own GP against target, not just their activity counts.
- Leads and the business head see the same pod numbers, and those numbers stay fixed once the week is locked.

**What's next:** A quarterly view, and click-through to the candidates behind each count; Invoicing in phase 2.

**Built with:** Google Apps Script, Google Sheets, Time-driven triggers, PDF mailers

---

## Delivery Desk

*A calling CRM for interns who phone college placement officers about employer campaigns.* · [Live demo](delivery-desk/index.html) · [Case study in the demo](delivery-desk/index.html#case)

**Context.** A campus delivery team runs hiring campaigns for employers, such as design challenges, ambassador programmes and graduate drives. Interns phone college placement officers to promote each campaign. Interns stay for only two to three months, so the team is always changing.

**What was going wrong**
- There was no visibility into how many calls each intern made, or how many connected.
- Lead lists were split up by hand. The same placement officer often appeared several times with small differences.
- When a call went unanswered, interns were supposed to email the placement officer, but nobody could check that they had.
- Spending on email and WhatsApp promotion wasn't tracked against registrations.
- Every new intern or departure needed ops to step in.

**Who uses it**
- **Intern:** Who do I call today? Logging a call should take seconds.
- **Associate:** Upload leads, record promotion spend and keep campaigns up to date.
- **Team lead or VP:** Who is hitting their dial and connect targets, and are follow-ups actually happening?

**What I built**
- Every upload is checked against a fixed template and duplicates are removed by rule. Clean leads are assigned round robin, up to a daily cap per intern.
- Each call is logged with a campaign, an outcome and an updated alternate number. An unanswered call creates a follow-up that's matched to the email the intern sends from their own account.
- Interns appear as tiles showing dials and unique connects against target, with a flag when follow-ups are missing.
- Campaign registrations and promotion spend sit side by side, which gives the cost per registration.

**Rules agreed with the team before building**
- A dial counts every attempt. A unique connect counts each placement officer once.
- Colleges can repeat, so a lead is a duplicate only if both its phone number and its email have been used before. If only one matches, the row is kept and that field is cleared.
- Follow-up emails go from the intern's own account, never a shared one. That's what makes them checkable.
- Only the team lead sets intern start and end dates, and only associates enter promotion spend.

**How data flows:** Lead upload (fixed template) → Validate and deduplicate → Round-robin assignment → Call log and Gmail check → Dashboard and email platform API

**Result**
- Rolled out to the whole calling team, with daily targets visible to every intern.
- Lead assignment and intern changes now run without ops.
- Student segments are pushed straight to the email platform through its API, with no CSV exports.

**What's next:** Sending email campaigns from the CRM through the platform's campaign API; Crediting registrations to the intern whose call drove them.

**Built with:** Google Apps Script, Gmail API, Email platform API, Google Sheets

---

## Run it locally

These are static files with no build step:

```bash
python3 -m http.server 8000   # then open http://localhost:8000
node tools/build-readme.js    # regenerate this README after editing assets/js/cases.js
```

Built with HTML, CSS and plain JavaScript, with no frameworks. The demos run a simulated live feed (`assets/js/live.js`), so payments, dials, interviews and deals keep arriving while you watch.

---

Built by **Ayush Tiwari**. [LinkedIn](https://www.linkedin.com/in/ayushtiwari-revops/)
