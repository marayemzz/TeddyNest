# TeddyNest | تيدي نست

TeddyNest is a nursery (childcare) management system: admissions and registration, child files, daily attendance, one requests system (absence and sick leave, early pickup, complaints), activities and printed forms.

The interface is Arabic and right-to-left, built 1:1 from the TeddyNest Figma design system.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm run lint
```

Until the backend exists, data lives in the browser (`localStorage`) and starts from sample data that matches the Figma screens. **Settings → استعادة البيانات التجريبية** resets it.

## What works today

| Area | Screens | What you can do |
| --- | --- | --- |
| Dashboard | لوحة التحكم | KPIs filtered by date, class and branch, today's alerts, monthly attendance chart, latest applications |
| Admissions | طلبات الالتحاق, زيارات الحضانة, المقابلات, قائمة الانتظار | Search and filter, new application with validation, edit, review, accept (creates the child file and parent account), waitlist, request missing documents, upload documents, reject, empty state, CSV export |
| Children | الأطفال, ملف الطفل | Class capacity, allergies, guardians and emergency numbers, authorised pickup people, monthly attendance, edit, print |
| Attendance | الحضور | Bulk marking by class and date, mark all present, save, CSV export |
| Requests | أذونات الغياب والمرض, الاستلام المبكر, الشكاوى | New request, approve and reject, filters, CSV export |

Activities and Settings show a placeholder until their Figma screens are designed.

## Design system

Everything visual comes from the Figma file **IT-GX-ERP (Copy)**, page "🧸 TeddyNest Nursery – Initial Pages".

- `src/styles/tokens.css`: the Figma variables (Basic, Accent, Grey, Status, Spacing, Radius) and effects. Do not add colours that are not in Figma.
- `src/app/globals.css`: the AR text styles (`t-h1` … `t-caption`).
- `src/components/ds/`: one component per Figma component.

| Figma component | Code |
| --- | --- |
| elevated, Secondary, Tertiary, Error secondary | `Button` / `ButtonLink` (`variant`) |
| TEXTFIELD-AR | `TextField`, `TextArea`, `DateField` |
| TEXTFIELD-AR + Dropdown-Menu / .Dropdown-Item | `Select` |
| status | `Status` (`tone`) |
| Statistic Card | `StatisticCard` |
| H3 + section card | `Section`, `H3`, `FieldRow` |
| infoItem | `InfoItem`, `InfoGrid` |
| Toggle-List | `ToggleList` |
| 07 Header-Tile + Table cell | `DataTable` |
| ItemActions | `ItemActions` |
| Breadcrumb, BackBtn | `Breadcrumb`, `PageBar` |
| Confirmation Message (Confirm) | `ConfirmDialog` |
| Line Chart | `LineChart` |
| Topbar, TN Sidebar Navigation | `src/components/shell/` |

Icons are the iconsax ("vuesax") set used in Figma, from `iconsax-react`.

### Font

The design font is **GE SS Two** (commercial, so it is not committed). The app uses it when it is installed on the machine and falls back to Alexandria. To ship GE SS Two, add the licensed files and load them with `next/font/local` in `src/app/layout.tsx`.

## Project layout

```
src/
  app/                 routes (App Router)
  components/ds/       design-system components
  components/shell/    app shell: sidebar, topbar
  features/            screens, one folder per module
  lib/                 types, sample data, store, formatting
```

## Live demo

https://marayemzz.github.io/TeddyNest/

The site is a static export (`output: "export"`) served by GitHub Pages from the `gh-pages` branch. `.github/workflows/deploy.yml` rebuilds it on every push to `main`. Detail pages use `?id=` links (for example `/children/view/?id=ch-124`) so they work without a server.
