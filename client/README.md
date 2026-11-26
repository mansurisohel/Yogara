# Yogara — client

React 19 + Vite + Tailwind 4. See the [root README](../README.md) for setup, configuration and deployment.

```bash
npm install
npm run dev     # http://localhost:5173, proxies /api -> http://localhost:5000
npm run build   # production bundle in dist/
npm test
```

Set `VITE_API_URL` (see `.env.example`) when the API is hosted on a different domain.
