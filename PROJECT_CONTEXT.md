# BreakHouse Billiards Project Context

BreakHouse Billiards is a mobile-first billiards club management app with a premium dark green, black, and gold UI theme.

## Audience And Views

- Home page is for reception staff.
- Logs page is for session history only.
- Dashboard is owner/admin focused.
- Dashboard should eventually be PIN protected.

## Core Workflow

Start session -> live timer/billing -> add extras -> end session -> final bill -> save to logs.

## Business Rules

- Table rates are editable from Dashboard.
- Extras menu items and prices are editable from Dashboard.
- Completed logs must preserve historical item names and prices even if menu items are edited later.
- Active sessions should keep the rate they started with even if Dashboard rates change.

## Implementation Guidance

- Do not redesign the UI unless explicitly asked.
- Preserve existing component structure and styling as much as possible.
- Use React state for now; no Firebase/backend yet unless explicitly requested.
- Keep changes small, focused, and safe.
