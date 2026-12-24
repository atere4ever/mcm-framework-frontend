# MCM Allocation Framework

App for the Medical Countermeasure (MCM) Allocation Framework, a modular tool for comparing ways to allocate
scarce medical countermeasures and testing them in an epidemic simulation.
Current case study: COVID-19 vaccines in six Nigerian states.

**Research prototype, not for decisions.** Several inputs are still assumptions, and the app shows which.

Screens: How many doses, and where? · Overview · Data behind the model · Cold chain by state

    npm install
    npm run dev

The app reads from https://mcm-framework-api.vercel.app. To use another server, set `VITE_API_BASE`, for example
`VITE_API_BASE=http://localhost:8000 npm run dev`.

Server code: https://github.com/atere4ever/mcm-framework-api
