# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.

## Analytics and reports

The Analytics page reads the project, infrastructure, activity, and account records already loaded by the application. Filters recalculate project and budget summaries, charts, insights, and table data. The table supports search, sorting, pagination, CSV export, and an XLSX workbook export; Print / Save PDF includes the filtered report and supports portrait or landscape orientation.

The current schema stores project budget and progress as current values, but does not store historical status/progress snapshots or budget transactions. It also has no project-to-personnel relationship, infrastructure municipality key, or activity-to-project/personnel relationship. Analytics labels these gaps instead of estimating values. App-user role/office summaries are admin-only in the interface, and project-lead summaries use the project's free-text `lead` field rather than a verified personnel assignment.

The existing client-side role checks are not a server-side security boundary. The current Supabase schema grants `anon` and `authenticated` broad access to application tables; securing analytics data for deployment requires a separately designed Supabase Auth and RLS policy change.
