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
| Setup | معالج الإعداد | First-run wizard: institution type (MoSS nursery or MOE KG), license and renewal date, branches, age programs with staff ratios, rooms and capacity, academic year, terms and holidays, first staff |
| Dashboard | لوحة التحكم | KPIs filtered by date, room and branch, live safety alerts, monthly attendance chart, latest applications |
| Parent portal | الرئيسية (ولي الأمر) | Each child's day: arrival and pickup, daily log, medication doses, incidents to sign, open invoices, new messages and announcements |
| Admissions | طلبات الالتحاق, زيارات الحضانة, المقابلات, قائمة الانتظار | Search and filter, new application with validation, edit, review, accept (creates the child file and parent account), waitlist in application order with seat offers that hold a seat for a set time (accept enrols the child, decline or expiry moves to the next family), request missing documents, upload documents, reject, empty state, CSV export |
| Children | الأطفال, ملف الطفل | Status (active, on hold, withdrawn, graduated) with reasons, room transfers with history, any number of guardians with one primary, custody notes and pickup bans, authorised pickup people with national ID, monthly attendance, edit, print |
| Check-in / out | الوصول والانصراف | Check-in with time and who brought the child, check-out only to authorised people, ID check, manager-approved exception for anyone else, late arrival, unexplained absence, late pickup, capacity and ratio alerts |
| Attendance | كشف الحضور اليومي | Bulk marking by room and date, arrival and pickup details, approved absence requests mark the day automatically, CSV export |
| Requests | أذونات الغياب والمرض, الاستلام المبكر, الشكاوى | New request, approve and reject (by permission), filters, CSV export |
| Billing | الفواتير, المتأخرات, بنود الرسوم | EGP fee items per program (monthly, per term, one-time, optional services like the bus), monthly invoice run with sibling discount, payments by cash, InstaPay, Fawry, Paymob, transfer or POS with references, receipts, overdue list, late fee, cancel, CSV export |
| Daily care | اليوميات | Bulk entry per room for meals, naps, toileting, mood and notes to parents, with allergy flags; the day's log shows on the child file |
| Incidents | الحوادث والإصابات | Incident report with type, severity, place, action taken and witnesses; parent notification and parent acknowledgement; close |
| Medication | الأدوية | Medication plans with guardian consent, today's dose schedule, given or not given with reason, late-dose alerts |
| Messages | المحادثات, الإعلانات | One conversation per child between staff and guardians with unread counts; announcements to everyone, a branch or a room, with read counts per family |
| Staff | الموظفين والصلاحيات, جدول الورديات | Staff list and form, role, branch and rooms; weekly shifts (Saturday to Thursday) and a ratio check per room for any date and time, with the half hours that are short of staff |
| Reports | التقارير | Attendance by room, fee collection by month and payment method, occupancy and waiting list, incidents by type and severity; CSV export for each |
| Settings | الإعدادات | Institution and license, branches, programs and rooms, calendar, permission matrix per role, demo data reset or a blank start |

The user menu in the top bar switches the role (owner, branch manager, admissions, teacher, assistant, nurse, accountant, parent) so you can see what each one sees. This is a demo switch until real logins exist. Teachers see only their rooms; parents see only their own children.

Activities shows a placeholder until its Figma screens are designed.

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
| TN Conversation Item, TN Message Bubble (Figma frames to add) | `ConversationItem`, `MessageBubble`, `ConversationPane` |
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
