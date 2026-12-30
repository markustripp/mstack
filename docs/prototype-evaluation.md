# Business app prototypes

Local evaluation, 2026-12-29. Seven prototypes were reviewed without editing them. The integration checks used disposable copies of the Nova starter.

## What repeated

| Example | Finding | Use next time |
| --- | --- | --- |
| Leave planning, Astra | Native date inputs and a custom staffing grid | Date fields for input. Keep the staffing rules in the app. |
| Leave planning, Sonnet | Custom monthly matrix and no company theme | Load the local theme automatically. Evaluate the planner against staffing and overlapping requests. |
| Sales, Astra | Handwritten SVG trends and sparklines | Start with shadcn Chart and semantic series colors. |
| Sales, Sonnet | Hand-sized bars and no company theme | Use the same chart component and local theme. |
| Campaigns, Astra | Native dates and checkboxes, custom empty state and timeline | Use date fields, Checkbox and Empty. Keep the short planning horizon as a design reference. |
| Campaigns, Sonnet | Native dates and a custom progress bar | Use date fields and Progress. |
| Campaigns, Opus | Native dates, custom progress and channel milestones | Use date fields and Progress. Keep expandable channels as a planner requirement. |

## Skeleton decisions

- **Management.** The current Records block already opens a row, edits fields and saves. Keep it as the reference. The mobile form test covered typed dates, a range, required input, save and an empty search.
- **Dashboard.** A Nova ChartContainer with Recharts and a Switch filtered two bars down to one in the company theme. Reuse Page, Chart and DataTable. Revisit a dedicated layout after a second report needs the same drill-down.
- **Planner.** Search the [Directory](https://ui.shadcn.com/docs/directory) by use case. [Kibo Gantt](https://www.kibo-ui.com/components/gantt) is a candidate for campaign schedules. A clean install in the test copy failed typechecking because its context trigger used `asChild`. Moving the inner div's classes onto the Nova trigger let it compile and select a campaign. The imported source also contains native buttons and effects that conflict with template lint rules. Keep this optional. Check dragging, keyboard controls, localization and narrow layouts before adoption. Leave requests need a staffing matrix with minimum coverage, which a project timeline alone cannot express.

Keep Workspace and Assistant on the roadmap. No new layout selector or Gantt dependency is needed for the next trial.

## Phase 5.5 · Leave planning, 2026-12-30

A new editor created a private draft through the local Hub's `create_app_prompt` tool. With an empty home directory, the starter picked up FORMRAUM from the Hub. A second run without a Hub or local design used neutral Nova. Both ran the same UI after the Hub stopped.

The first staffing warning took 12.4 seconds from starting the local command through writing a small view and clicking a request. The checkout, npm cache and browser test were prepared. This excludes prompt delivery and the rest of the implementation. A fresh client comparison is still open.

Approving one of two overlapping requests blocked the other. Approval, rejection, team switching and the empty state passed on desktop and mobile. Adding Tabs during development initially caused a React hook error and a reload. Scanning the bundled UI at Vite startup avoided both in two repeat runs.

## Next trial

Use the same prompt and theme in each client. Start timing when submitting the prompt. Log the first useful action, then the full handoff separately. Record the model and whether dependencies were cached. Do not count the generic starter. Try one unfamiliar use case too.

The local starter opened its sample form in about 4.5 seconds with cached npm packages. A separate small leave example took 28 seconds from starting the command through writing the view and clicking a request to reveal a staffing conflict. These are development checks. The under-60-second goal still needs a full prompt-to-click trial.
