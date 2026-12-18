# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Local API proxy

The Vite development server proxies `/api` requests to the deployed backend, `https://myinvoice-f70e.onrender.com`, by default. Start the frontend with `npm run dev` from this folder to use the local frontend with the deployed backend.

To run both the frontend and Spring Boot backend locally, create `.env.development.local` in this folder with:

```env
VITE_API_PROXY_TARGET=http://localhost:10000
```

For production, `VITE_API_BASE_URL` controls the API URL used by the built frontend. The default fallback is `https://myinvoice-f70e.onrender.com/api`; set `VITE_API_BASE_URL=/api` when the frontend and backend are served from the same origin.

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
