## MedTech Weatherwise Agent - Intelligent Supply Chain

Temperature-controlled logistics for surgical supplies. Implants, heart valves, tissue grafts and biologics are scrapped if they get too warm or too cold in transit. The **WeatherWise agent** finds at-risk shipments, checks the live forecast and the supplier's SOP, finds backup stock, and sends the email and SMS escalation. A person approves every escalation.

Everything runs on Databricks: the data and tools are governed in Unity Catalog, the agent runs on Model Serving and calls its model through the Unity AI Gateway, and the presenter app is a Databricks App.

![Command Center](img/16_app_command_center.png)

---

### Scenario

Business process today
![](img/manual_flow.png)

With the agent
![](img/agent_flow.png)

---

### Architecture

The app's **Architecture** modal (demo bar) shows the whole solution on one page. Hover any box to light up what feeds it and what it feeds.

![Architecture](img/15_app_architecture.png)

```mermaid
flowchart LR
  subgraph SRC["Sources"]
    W[Outside world<br/>weather · Open-Meteo]
    S[Shipments & inventory<br/>synthetic data]
    P[Supplier SOPs<br/>escalation documents]
    L[Shipment sensor loggers<br/>temp · humidity · GPS]
  end

  subgraph DBX["Databricks"]
    J[Lakeflow Job<br/>loads the data]
    ZB[Zerobus Ingest<br/>gRPC · no Kafka]

    subgraph UC["Unity Catalog"]
      T[Delta tables<br/>shipments · inventory · suppliers<br/>sites · facilities]
      O[Genie Ontology<br/>modeled + learned knowledge]
      VS[Vector Search<br/>supplier_sops_vs_index]
    end

    subgraph TOOLS["Agent tools"]
      CW[check_weather<br/>Open-Meteo]
      F[UC functions<br/>get_shipments · get_backup_inventory<br/>get_supplier_details · temp_gap]
      AL[Alerts<br/>send_email · send_sms]
      SS[SOP search<br/>search_supplier_sops]
      GA[Genie agent<br/>Genie API · people only]
    end

    GW[Unity AI Gateway<br/>model service weatherwise_llm → GPT 5.6<br/>cost controls · policies · observability]
    A[WeatherWise agent<br/>Model Serving · ResponsesAgent]
    LB[Lakebase<br/>synced tables · fast app reads]
    ML[MLflow<br/>traces every run · evaluation]
  end

  subgraph APP["Databricks App · people approve"]
    FE[Front end<br/>chat · approvals] --> BE[Backend API<br/>runs as the user]
  end
  G1[Genie One<br/>ask any data question]

  S & P --> J --> T
  L -. live .-> ZB -. live .-> T
  T --> VS
  T --> F
  VS --> SS
  O --> GA
  W -.-> CW
  CW & F & AL & SS --> A
  GW <--> A
  A -.-> ML
  T -- synced tables --> LB
  BE <--> A
  BE <--> LB
  BE <-. Genie API .-> GA
  G1 <-. Genie API .-> GA
```

- **Genie Ontology** in Unity Catalog has two parts. *Modeled knowledge* is defined, governed and certified in UC: the `shipment_risk_metrics` metric view, the Supply Chain domain, the "Cold-Chain Shipment Risk" page and certification. *Learned knowledge* is auto-extracted from assets and usage: metric views, dashboards, SQL queries and Genie Agents.
- **Genie** answers people's questions from the app and from Genie One. The WeatherWise agent doesn't call it.
- **Sensor data in this demo:** the diagram shows the production pattern, with loggers streaming through Zerobus Ingest. Here, each shipment's latest reading is the `last_recorded_temp_f` column in the synthetic `shipments` data.

| Stage | What happens | Where |
|---|---|---|
| **Load** | CSVs land in a UC volume and become Delta tables and relative-date views, plus the metric view, the Genie space and the UC function tools | `setup` job (`data/setup_data.ipynb`, `uc_semantics/`, `agent_src/tools/uc_tools/`) |
| **Build + evaluate** | The agent is tested, evaluated with LLM judges, logged and registered to UC | `agent_eval` job (`agent_src/agent_eval_notebook.ipynb`) |
| **Serve** | `agents.deploy` puts the registered version on Model Serving. The agent calls GPT through the Unity AI Gateway model service `weatherwise_llm` | endpoint `agents_bldemos-agentbricks_weatherwise-weatherwise` |
| **Experience** | The app reads the tiles, table and map from Lakebase synced tables (SQL warehouse as fallback), streams the agent, and asks Genie over the Genie API | `dapp/` (app `weatherwise-chat-agent`) |

---

### The app

One **Command Center** page:

- **Status tiles**: total shipments, then one tile per status (In-Transit, Delayed, Out-for-Delivery, Label-Create, Delivered). Click a tile to filter the table and the map.
- **Active shipments** (left): riskiest first, meaning out-of-range sensors, then delays, then STAT priority. Click a row to fly to it on the map. **Ask** sends that shipment to the agent.
- **Network map** (right): supply centers, distribution centers, hospitals and clinics, with routes colored by risk (red out of temperature range, amber delayed, green on track). Views: US, Northeast, NYC. A selected shipment is labeled on the map; press Esc or the chip in the map toolbar to clear it.
- **Inventory**: on-hand units by product and site.

The **assistant drawer** (Ask WeatherWise) has two tabs:

- **WeatherWise agent**: streams each tool call with its request and response, then the answer. Its suggested prompts use today's weather hot spots (`/api/weather/hotspot`).
- **Ask Genie**: plain-English questions over the same tables, answered as the signed-in user, with the SQL shown.

The header links to the AI/BI **Dashboard** and **Genie One** when they're configured.

The **demo bar** is for presenters:

| Button | What it does |
|---|---|
| **Walkthrough (T)** | Guided tour of the demo. Press T to start or end it, ← → to step, Esc to stop |
| **Problem & Solution** | The problem, the solution and four before → after shifts |
| **Outcome Maps** | Life Sciences outcome map with this app's use case highlighted |
| **Architecture** | The interactive diagram above |
| **Talk Track & FAQs** | Opens `talk-track.html` in a small window: the SA talk track and likely questions |
| **Reset demo** | Closes everything and clears both conversations |

Terms: **STAT** = needed for a scheduled procedure, ships first. **Excursion** = the latest sensor reading is outside the product's allowed range.

---

### The agent

One tool-calling agent (`agent_src/weatherwise_agent.py`), wrapped as an MLflow **ResponsesAgent**. It's a small loop around a LangChain chat model with bound tools, with no LangGraph. Independent tool calls run in parallel. On follow-up questions, results of read-only tools are reused from earlier in the conversation, while email and SMS always run again so they can be resent.

The system prompt organizes the work as a crew of roles:

| Role | Job | Tools |
|---|---|---|
| **SQL analyst** | Find shipments by destination, status or ID, with each product's allowed range | `get_shipments` |
| **Meteorologist** | Check the forecast on the route and classify weather and temperature risk | `check_weather`, `temp_gap` |
| **Escalation analyst** | Find the supplier's escalation contact, nearby backup stock and the SOP step for this product and issue | `get_supplier_details`, `get_backup_inventory`, `search_supplier_sops` |
| **Email copywriter** | Write and send the escalation summary | `send_email` |
| **Texter** | Send a short SMS alert | `send_sms` |
| **Event networking** | Event greeting text with a LinkedIn link, separate from escalations | `send_connect_sms` |

#### Tools

| Tool | Type | What it does |
|---|---|---|
| `get_shipments` | UC function | Shipments with carrier, status, priority, delay and the latest sensor reading |
| `get_backup_inventory` | UC function | Nearby backup stock |
| `get_supplier_details` | UC function | Supplier info and escalation contacts |
| `temp_gap` | UC function | How far a temperature is from the allowed limit |
| `search_supplier_sops` | Vector Search | The matching supplier SOP, cited |
| `check_weather` | Custom (Python) | Current temperature and a 7-day forecast from Open-Meteo |
| `send_email` | Custom (Python) | Escalation email via Mailgun |
| `send_sms` | Custom (Python) | SMS alert via Twilio |
| `send_connect_sms` | Custom (Python) | Event greeting with `LINKEDIN_URL` |

The model is the Unity AI Gateway **model service** `<catalog>.<schema>.weatherwise_llm`. It routes to `LLM_DESTINATION_MODEL` (GPT 5.6) and logs every call to the inference table `weatherwise_llm_payload`.

---

### Demo data

Synthetic and seeded, generated by `data/generate_synthetic_data.py`:

| File | Rows | What it holds |
|---|---|---|
| `shipments.csv` | 150 | Product, supplier, route, carrier, status, delay, priority, procedure date, latest sensor reading, the product's allowed range, and origin/destination coordinates |
| `inventory.csv` | 105 | On-hand units by site, product and lot expiry |
| `sites.csv` | 25 | 10 supply centers and 15 distribution centers |
| `facilities.csv` | 60 | 38 hospitals and 22 clinics, each served by a site |
| `suppliers.csv` | 10 | Supplier contacts and escalation references |
| `supplier_sops.csv` | 96 | Product-specific supplier SOPs, indexed for Vector Search |

Products (fictional, based on real device and biologic categories):

| Product | Based on | Allowed range (°F) | Why |
|---------|----------|--------------------|-----|
| Frozen Fibrin Sealant Kit | Frozen topical fibrin sealant | -22 to -4 | Must stay frozen; a dry-ice gap thaws it |
| Frozen Bone Allograft (cryopreserved) | Cryopreserved bone tissue | -112 to -40 | Deep-frozen; warming means quarantine |
| Refrigerated Thrombin Hemostat | Refrigerated topical thrombin | 36 to 46 | 2–8 °C; freezing or warming is an excursion |
| Corneal Tissue Graft (cold-storage medium) | Eye-bank corneal graft | 36 to 46 | 2–8 °C; freezing destroys the tissue |
| Bioprosthetic Aortic Valve (bovine tissue) | Bioprosthetic tissue valve | 50 to 77 | Room temperature; never freeze |
| Cardiac Stent Kit (coated) | Drug-eluting coronary stent | 59 to 77 | Heat degrades the drug coating |
| Drug-Coated Balloon Catheter (paclitaxel) | Paclitaxel drug-coated balloon | 59 to 86 | Upper-limit product; heat is the failure mode |

#### Runs on any day (relative dates)

Shipment and inventory dates are stored as **days from the demo date** in `shipments_base` and `inventory_base`. `shipments` and `inventory` are **views** that add those days to today (America/New_York), so the agent, UC functions, metric view, Genie and dashboard always see current dates with no refresh job. Lakebase syncs the `*_base` tables, and the app does the same date math in its Postgres queries (`pt()` in `dapp/app.py`).

Weather is never stored. The agent and the app read the live forecast from Open-Meteo.

---

## Installation & setup

### Prerequisites

- A Databricks workspace with **Unity Catalog**, **Model Serving**, **Vector Search** and a **SQL warehouse**
- The Databricks CLI, authenticated to that workspace (`--profile <PROFILE>` below)
- Optional: **Lakebase** for fast app reads. Without it, the app reads from the SQL warehouse.
- Optional: **Mailgun** (email) and **Twilio** (SMS). Without them, remove those tools from `weatherwise_agent.py` and the system prompt. To check them first, use `tests/manually_test_tools.ipynb`.

### 1. Configure the environment

Copy `_env` to `.env` and fill it in. `.env` is gitignored, but the bundle uploads it to your private workspace folder so the notebooks can read it.

| Variable | Used by | Notes |
|---|---|---|
| `TARGET_CATALOG`, `TARGET_SCHEMA` | everything | e.g. `bldemos` / `agentbricks_weatherwise` |
| `WAREHOUSE_ID` | setup notebooks, UC functions | Keep it in step with the bundle variable `sql_warehouse_id` |
| `GENIE_ID` | `uc_semantics/deploy_genie_space.py` | The Genie space to update; leave empty to create a new one |
| `AGENT_NAME` | eval notebook, email tool | UC model `<catalog>.<schema>.<AGENT_NAME>`; email sender name |
| `MLFLOW_EXPERIMENT` | eval notebook | Experiment under `/Users/<you>/` |
| `VS_INDEX`, `VS_INDEX_BASE_TABLE`, `RETRIEVER_TOOL_NAME` | agent, setup | SOP retrieval |
| `AI_GATEWAY_MODEL` | agent, `setup_ai_gateway.py` | The model service, e.g. `bldemos.agentbricks_weatherwise.weatherwise_llm` |
| `LLM_DESTINATION_MODEL` | `setup_ai_gateway.py` | Where the service routes, e.g. `system.ai.databricks-gpt-5-6-sol` |
| `AI_GATEWAY_BASE_URL` | agent | `https://<workspace>/ai-gateway/mlflow/v1` |
| `AGENT_LLM_SECRET_SCOPE` | eval notebook | Secret scope with the agent LLM service principal's OAuth credentials (default `weatherwise-agent`) |
| `MAILGUN_API_URL`, `MAILGUN_API_KEY`, `SENDER`, `RECIPIENT` | `send_email` | Optional |
| `SMS_ACCOUNT_SID`, `SMS_AUTH_TOKEN`, `SMS_ACCOUNT_ID` | `send_sms` | Optional. An API key SID (`SK…`) and its secret; `SMS_ACCOUNT_ID` (`AC…`) only if your key needs it |
| `LINKEDIN_URL` | `send_connect_sms` | Optional |

The app's own settings are in `dapp/app.yaml`. The serving endpoint, warehouse, Genie space and Lakebase database come from bundle resources (`valueFrom`). `DASHBOARD_ID` and the optional `GENIE_ONE_URL` turn on the header links.

### 2. Deploy the bundle and load the data

```bash
databricks bundle validate --profile <PROFILE>
databricks bundle deploy   --profile <PROFILE>
databricks bundle run setup --profile <PROFILE>
```

`deploy` uploads the repo (including `.env`) to `/Workspace/Users/<you>/weatherwise-agent-demo/files`, creates the two jobs and configures the app. The **`setup`** job (serverless) then runs:

| Task | What it does |
|---|---|
| `setup_data` | Schema, volume, CSV upload, Delta tables and relative-date views, and the Vector Search endpoint |
| `uc_semantics` | The `shipment_risk_metrics` metric view |
| `genie_space` | Creates or updates the Genie space from `uc_semantics/genie_space.json` |
| `uc_functions` | The four UC function tools |

The SOP vector index notebook (`agent_src/tools/uc_tools/tool_uc_vector_index.ipynb`) isn't in the job, and its first cell exits on purpose because the index already exists in the demo workspace. To build the index in a new workspace, delete that cell and run the notebook once.

The "Cold-Chain Shipment Risk" page is created separately with `uc_semantics/create_page.py` (see `uc_semantics/HANDOFF.md`).

### 3. Give the agent access to its model (once)

The deployed agent calls the model service as a dedicated service principal, because Model Serving's automatic auth passthrough doesn't cover model services:

```bash
./scripts/setup_agent_llm_sp.sh <PROFILE>   # workspace admin; --rotate mints a new secret
```

This creates the service principal and the `weatherwise-agent` secret scope. The agent's tools keep automatic auth passthrough through their declared resources, so **no PAT is stored on the endpoint**.

### 4. Build, evaluate, register and deploy the agent

```bash
databricks bundle run agent_eval --profile <PROFILE>
```

| Task | What it does |
|---|---|
| `setup_ai_gateway` | Creates the model service `weatherwise_llm` and grants the agent's service principal `EXECUTE` on it |
| `agent_eval` | Runs `agent_src/agent_eval_notebook.ipynb`: test one escalation, log the model with its UC function and index resources, evaluate with `mlflow.genai.evaluate` (Correctness, Safety, RelevanceToQuery, Guidelines), register to UC, and deploy with `agents.deploy` to `agents_<catalog>-<schema>-<AGENT_NAME>` (15–25 minutes to become READY) |

Notebook runs and the served endpoint both log traces to the `MLFLOW_EXPERIMENT` experiment. The endpoint's request and response payloads go to the inference table `<catalog>.<schema>.weatherwise_payload`.

### 5. Lakebase synced tables (optional)

When its `postgres` resource is set, the app reads the tiles, table and map from Lakebase. Synced tables are created with the CLI, because bundles can't define them yet. The commands, primary keys and the app's read grant are in the comments under the `postgres` resource in `databricks.yml`. After each `setup` run, re-sync them:

```bash
scripts/lakebase_resync.sh --profile <PROFILE>
```

### 6. Deploy the app

```bash
cd dapp/frontend && npm install && npm run build && cd -   # builds into dapp/static; only after UI changes
databricks bundle deploy --profile <PROFILE>
databricks bundle run weatherwise_chatapp --profile <PROFILE>
```

**Local development:** from `dapp/`, run the backend with `uv run --python 3.12 --with-requirements requirements.txt --with uvicorn uvicorn app:app --port 8000`. Set `DATABRICKS_CONFIG_PROFILE`, `TARGET_CATALOG`, `TARGET_SCHEMA`, `WAREHOUSE_ID`, `GENIE_SPACE_ID` and `SERVING_ENDPOINT`, and optionally `LAKEBASE_ENDPOINT` and `LAKEBASE_SCHEMA`. `MAP_CSV_DIR=../data` serves the map from the CSVs. Then run `npm run dev` in `dapp/frontend/`; Vite proxies `/api` to port 8000.

### AI/BI dashboard

`dashboards/weatherwise_insights.lvdash.json` is the **WeatherWise Supply Chain Insights** dashboard: KPIs, arrivals by status, delay causes, excursions by product, delays by carrier, a destination map, a backup-stock heatmap and an at-risk table, with filters for priority, carrier, product and state. `dashboards/build_dashboard.py` builds it from `ds_ship.sql` and `ds_inv.sql`.

```bash
python3 dashboards/build_dashboard.py
databricks lakeview update <DASHBOARD_ID> --dataset-catalog bldemos --dataset-schema agentbricks_weatherwise \
  --serialized-dashboard "$(cat dashboards/weatherwise_insights.lvdash.json)" --profile <PROFILE>
databricks lakeview publish <DASHBOARD_ID> --warehouse-id <WAREHOUSE_ID> --profile <PROFILE>
```

---

### Repository layout

```
databricks.yml                  # Bundle: the app, the setup job, the agent_eval job
_env                            # Template for .env (no secrets)
agent_src/
├── weatherwise_agent.py        # The agent (ResponsesAgent tool-calling loop) and its system prompt
├── setup_ai_gateway.py         # Unity AI Gateway model service + EXECUTE grant
├── agent_eval_notebook.ipynb   # Test → log → evaluate → register → deploy
└── tools/
    ├── uc_tools/               # UC function tools + the SOP vector index notebook
    └── custom_tools/           # check_weather (Open-Meteo), send_email (Mailgun), send_sms + send_connect_sms (Twilio)
data/                           # Synthetic CSVs, generate_synthetic_data.py, setup_data.ipynb
uc_semantics/                   # Metric view, Genie space config, the Cold-Chain Shipment Risk page
dashboards/                     # AI/BI dashboard and its builder
scripts/                        # Agent LLM service principal setup, Lakebase re-sync
dapp/                           # Databricks App
├── app.py                      # FastAPI: /api/health · overview · shipments/at-risk · map · weather/hotspot
│                               #          genie/ask · agent/chat · agent/stream; serves the built front end
├── app.yaml                    # Runtime env; valueFrom keys match the bundle resource names
├── frontend/                   # Vite + React 19 + lucide + react-leaflet (no Tailwind) → builds into dapp/static
│   ├── public/talk-track.html  # The presenter talk track and FAQs
│   └── src/
│       ├── tour.ts             # Walkthrough steps
│       └── components/         # CommandCenter · NetworkMap · InventoryGrid · AssistantDrawer (AgentChat, GeniePanel)
│                               # Modals (Problem & Solution, Outcome Maps, Architecture) · Walkthrough · Markdown
└── static/                     # Built front end (committed, so the app deploys without a Node build)
tests/manually_test_tools.ipynb # Manual checks for weather, email and SMS
img/                            # README screenshots
```

`genie/` and `setup.sh` come from the original version of this demo; the `setup` job and `uc_semantics/deploy_genie_space.py` replace them.

Bundle sync: `.env` is explicitly **included** (it's gitignored, but the notebooks read it in the workspace), and `dapp/frontend/node_modules` is **excluded** (otherwise app deploys hang on "Downloading source code").

---

© 2025 — *Authored by Bobby Leach*
