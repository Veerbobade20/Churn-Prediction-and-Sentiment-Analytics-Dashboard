# ChurnIQ — AI-Driven Churn & Sentiment Dashboard

ML-powered customer churn prediction with AI sentiment analysis.

## Quick Start

```bash
npm install
npm run dev
```

Then open http://localhost:5173

## What You Get

- **📊 Overview** — KPI cards, churn trend, risk distribution, scatter plots
- **👥 Customers** — Full table with ML churn scores, search, filter, AI deep-dive per customer
- **🧠 Sentiment AI** — Claude AI analyzes feedback, batch scan, executive summary
- **🔮 What-If Simulator** — Adjust discount/NPS/support params, see predicted churn change
- **💬 AI Analyst Chat** — Ask questions about your data in plain English

## CSV Upload

Upload your own CSV on the home screen. Supported columns:

| Column | Description |
|--------|-------------|
| `name` | Customer name |
| `plan` | Basic / Standard / Premium / Enterprise |
| `tenure` | Months active |
| `login_freq` | Logins per month |
| `nps_score` | NPS score (1–10) |
| `support_tickets` | Open tickets |
| `payment_delays` | Number of late payments |
| `feature_usage` | Feature usage % |
| `monthly_revenue` | MRR in USD |
| `region` | North/South/East/West/Central |
| `feedback` | Customer review text |

Missing columns are **auto-calculated** by the ML model (Logistic Regression).

A ready-to-use sample is included: `sample-customers.csv`

## AI Features (Anthropic API)

The dashboard calls the Anthropic API directly from the browser for:
- Per-customer sentiment analysis
- Batch feedback scan
- AI analyst chat

This works out of the box in the Claude artifact viewer. For local use, you need to either:

**Option A — Use a proxy (recommended)**  
Add a simple Express proxy so your API key stays server-side:

```bash
npm install express cors
```

Create `server.js`:
```js
import express from 'express'
import cors from 'cors'

const app = express()
app.use(cors())
app.use(express.json())

app.post('/api/claude', async (req, res) => {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify(req.body)
  })
  const data = await r.json()
  res.json(data)
})

app.listen(3001, () => console.log('Proxy running on :3001'))
```

Then in `src/App.jsx`, replace the fetch URL:
```js
// Change this in all 3 fetch calls:
"https://api.anthropic.com/v1/messages"
// To:
"http://localhost:3001/api/claude"
```

Run both: `node server.js` and `npm run dev`

**Option B — Browser header injection (dev only)**  
Add your API key directly (not for production):
In `src/App.jsx`, add to all fetch headers:
```js
"x-api-key": "sk-ant-YOUR_KEY_HERE",
"anthropic-version": "2023-06-01"
```

## Tech Stack

- React 18 + Vite
- Recharts (all charts)
- Logistic Regression (pure JS, no ML library needed)
- Anthropic Claude API (sentiment + chat)
