## MedTech Weatherwise Agent - Intelligent Supply Chain

Temperature-controlled logistics for surgical supplies. Implants, heart valves, tissue grafts and biologics are scrapped if they get too warm or too cold in transit. The **WeatherWise agent** finds at-risk shipments, checks the live forecast and the supplier's SOP, finds backup stock, and sends the email and SMS escalation. A person approves every escalation.

Everything runs on Databricks: data and tools are governed in Unity Catalog, the agent runs on Model Serving and calls its model through the Unity AI Gateway, and the presenter app is a Databricks App.

![Command Center](img/16_app_command_center.png)

---

### Scenario

Business process today
![](img/manual_flow.png)

With the agent
![](img/agent_flow.png)

---

### Architecture

The app's **Architecture** modal shows the whole solution. Hover any box to light up what feeds it and what it feeds.

![Architecture](img/15_app_architecture.png)

- **Genie Ontology** has *modeled knowledge* (defined, governed and certified in UC: the `shipment_risk_metrics` metric view, the Supply Chain domain, the "Cold-Chain Shipment Risk" page) and *learned knowledge* (auto-extracted from assets and usage).
- **Genie** answers people's questions from the app and from Genie One. The agent doesn't call it.
- **Sensor data:** the diagram shows loggers streaming through Zerobus Ingest, the production pattern. In this demo, each shipment's latest reading is the `last_recorded_temp_f` column in the synthetic data.

| Stage | What happens | Where |
|---|---|---|
| **Load** | CSVs become Delta tables and relative-date views, plus the metric view, Genie space and UC function tools | `setup` job |
| **Build + evaluate** | The agent is tested, evaluated with LLM judges, logged and registered to UC | `agent_eval` job |
| **Serve** | Model Serving hosts the agent; it calls GPT 5.6 through the Unity AI Gateway model service `weatherwise_llm` | `agents_bldemos-agentbricks_weatherwise-weatherwise` |
| **Experience** | The app reads from Lakebase synced tables (SQL warehouse as fallback), streams the agent and asks Genie | app `weatherwise-chat-agent` |

---

### The app

- **Command Center:** status tiles that filter everything, the riskiest shipments on the left (**Ask** sends one to the agent), and the network map on the right with routes colored by risk. Inventory by site sits below.
- **Assistant drawer:** the WeatherWise agent, which streams each tool call and its result, and **Ask Genie** for plain-English questions over the same tables, with the SQL shown.
- **Demo bar:** **Walkthrough (T)** for a guided tour, **Problem & Solution**, **Outcome Maps**, **Architecture**, **Talk Track & FAQs** and **Reset demo**.

**STAT** means needed for a scheduled procedure. An **excursion** is a sensor reading outside the product's allowed range.

---

### The agent

One tool-calling agent (`agent_src/weatherwise_agent.py`), wrapped as an MLflow **ResponsesAgent**: a small loop around a chat model with bound tools, no LangGraph. Independent tool calls run in parallel, and follow-ups reuse earlier read-only results. The system prompt splits the work into roles:

| Role | Tools |
|---|---|
| **SQL analyst**: find shipments and their allowed ranges | `get_shipments` (UC function) |
| **Meteorologist**: forecast on the route, temperature risk | `check_weather` (Open-Meteo), `temp_gap` (UC function) |
| **Escalation analyst**: supplier contact, backup stock, the SOP step | `get_supplier_details`, `get_backup_inventory` (UC functions), `search_supplier_sops` (Vector Search) |
| **Email copywriter** and **texter**: send the escalation | `send_email` (Mailgun), `send_sms` (Twilio) |
| **Event networking**: greeting text with a LinkedIn link | `send_connect_sms` (Twilio) |

The data is synthetic and runs on any day: dates are stored relative to today. See [`data/README.md`](data/README.md) for the tables and products.

---

## Setup

**You need:** a Databricks workspace with Unity Catalog, Model Serving, Vector Search and a SQL warehouse, and the Databricks CLI. Lakebase, Mailgun and Twilio are optional. Without Mailgun or Twilio, remove those tools from `weatherwise_agent.py`.

### 1. Configure

Copy `_env` to `.env` and fill it in. It's gitignored, but the bundle uploads it so the notebooks can read it. Most values are names. The ones to get right:

- `AI_GATEWAY_MODEL`: the model service, e.g. `bldemos.agentbricks_weatherwise.weatherwise_llm`
- `LLM_DESTINATION_MODEL`: where it routes, e.g. `system.ai.databricks-gpt-5-6-sol`
- `WAREHOUSE_ID`: keep it in step with the bundle variable `sql_warehouse_id`
- `GENIE_ID`: the Genie space to update (empty creates a new one)
- `SMS_ACCOUNT_SID` / `SMS_AUTH_TOKEN`: a Twilio API key SID (`SK…`) and its secret

The app's settings are in `dapp/app.yaml`; its endpoint, warehouse, Genie space and Lakebase database come from bundle resources.

### 2. Deploy the bundle and load the data

```bash
databricks bundle deploy --profile <PROFILE>
databricks bundle run setup --profile <PROFILE>
```

The `setup` job loads the data and creates the views, Vector Search endpoint, metric view, Genie space and UC functions. Two things it doesn't do:

- **The SOP vector index.** `agent_src/tools/uc_tools/tool_uc_vector_index.ipynb` exits in its first cell because the index already exists in the demo workspace. In a new workspace, delete that cell and run it once.
- **The UC page.** Create it with `uc_semantics/create_page.py`.

### 3. Deploy the agent

```bash
./scripts/setup_agent_llm_sp.sh <PROFILE>          # once, as a workspace admin
databricks bundle run agent_eval --profile <PROFILE>
```

The script creates the service principal the agent uses to call its model service, because Model Serving's auth passthrough doesn't cover model services. No PAT is stored on the endpoint. The job then creates the model service, and tests, evaluates, registers and deploys the agent. The endpoint takes 15–25 minutes to become ready.

### 4. Lakebase (optional)

Create the synced tables with the CLI (commands are in the comments in `databricks.yml`), then re-sync after each `setup` run with `scripts/lakebase_resync.sh --profile <PROFILE>`.

### 5. Deploy the app

```bash
cd dapp/frontend && npm install && npm run build && cd -   # only after UI changes
databricks bundle deploy --profile <PROFILE>
databricks bundle run weatherwise_chatapp --profile <PROFILE>
```

To run it locally, start the backend from `dapp/` with `uvicorn app:app --port 8000` (set `TARGET_CATALOG`, `TARGET_SCHEMA`, `WAREHOUSE_ID`, `GENIE_SPACE_ID` and `SERVING_ENDPOINT`), then `npm run dev` in `dapp/frontend/`.

The AI/BI dashboard is in `dashboards/`. Rebuild it with `python3 dashboards/build_dashboard.py`, then publish it with `databricks lakeview update` and `databricks lakeview publish`.

---

### Repository layout

```
databricks.yml    # Bundle: the app, the setup job, the agent_eval job
agent_src/        # The agent, its tools, the AI Gateway setup and the eval notebook
data/             # Synthetic CSVs, the generator and the load notebook
uc_semantics/     # Metric view, Genie space config, the UC page
dapp/             # The Databricks App: FastAPI backend, React front end, built static files
dashboards/       # AI/BI dashboard
scripts/          # Agent service principal setup, Lakebase re-sync
tests/            # Manual checks for weather, email and SMS
```

`genie/` and `setup.sh` are from the original version of this demo; the `setup` job replaces them.

---

© 2025 — *Authored by Bobby Leach*
