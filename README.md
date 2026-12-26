# MCM Allocation Framework

App for the Medical Countermeasure (MCM) Allocation Framework, a modular tool for comparing ways to allocate
scarce medical countermeasures and testing them in an epidemic simulation.
Current case study: COVID-19 vaccines in eight Nigerian states. Ghana and Kenya are planned next.

**Research prototype with working results, not peer reviewed. Not for decisions.** Several inputs are estimates or stand-ins, and the app shows which.

Screens: How many doses, and where? · What if the map is wrong? · Run it live · Overview · Progress · Data behind the model · Wastage by state

Each screen has its own link: `#planner`, `#map`, `#live`, `#dashboard`, `#progress`, `#assessment` and `#wastage`.

    npm install
    npm run dev

The app reads from https://mcm-framework-api.vercel.app. To use another server, set `VITE_API_BASE`, for example
`VITE_API_BASE=http://localhost:8000 npm run dev`.

Live simulations run on https://mcm-live-simulation.onrender.com. Set `VITE_SIM_BASE` to use another address, or to an
empty value to hide that screen.

Server code: https://github.com/atere4ever/mcm-framework-api
