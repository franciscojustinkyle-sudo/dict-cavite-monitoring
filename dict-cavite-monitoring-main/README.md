# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

## Supabase authentication

1. Create a Supabase project.
2. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` using the project's API settings. Use only the publishable/anon key in this browser app; never put a service-role key here.
3. Run [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase SQL Editor. It creates a private `profiles` table and a trigger that saves the username and full name whenever Supabase Auth creates an account.
4. Restart the Vite server after changing `.env`.

Sign-up requires a unique username, email address, and password. Supabase stores the account in Auth and creates its profile through the database trigger. If email confirmation is enabled in Supabase, users must confirm their email and then sign in with that email address. Local sample accounts continue to work for development.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
