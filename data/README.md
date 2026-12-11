# Demo data

Synthetic and seeded. Regenerate with `python3 data/generate_synthetic_data.py`; `setup_data.ipynb` loads it (the `setup` job runs it).

| File | Rows | What it holds |
|---|---|---|
| `shipments.csv` | 150 | Product, supplier, route, carrier, status, delay, priority, procedure date, latest sensor reading (`last_recorded_temp_f`), the product's allowed range, and origin/destination coordinates |
| `inventory.csv` | 105 | On-hand units by site, product and lot expiry |
| `sites.csv` | 25 | 10 supply centers and 15 distribution centers |
| `facilities.csv` | 60 | 38 hospitals and 22 clinics, each served by a site |
| `suppliers.csv` | 10 | Supplier contacts and escalation references |
| `supplier_sops.csv` | 96 | Product-specific supplier SOPs, indexed for Vector Search |

## Products

Fictional, based on real device and biologic categories:

| Product | Based on | Allowed range (°F) | Why |
|---------|----------|--------------------|-----|
| Frozen Fibrin Sealant Kit | Frozen topical fibrin sealant | -22 to -4 | Must stay frozen; a dry-ice gap thaws it |
| Frozen Bone Allograft (cryopreserved) | Cryopreserved bone tissue | -112 to -40 | Deep-frozen; warming means quarantine |
| Refrigerated Thrombin Hemostat | Refrigerated topical thrombin | 36 to 46 | 2–8 °C; freezing or warming is an excursion |
| Corneal Tissue Graft (cold-storage medium) | Eye-bank corneal graft | 36 to 46 | 2–8 °C; freezing destroys the tissue |
| Bioprosthetic Aortic Valve (bovine tissue) | Bioprosthetic tissue valve | 50 to 77 | Room temperature; never freeze |
| Cardiac Stent Kit (coated) | Drug-eluting coronary stent | 59 to 77 | Heat degrades the drug coating |
| Drug-Coated Balloon Catheter (paclitaxel) | Paclitaxel drug-coated balloon | 59 to 86 | Upper-limit product; heat is the failure mode |

## Relative dates

Shipment and inventory dates are stored as days from the demo date in `shipments_base` and `inventory_base`. The `shipments` and `inventory` views add those days to today (America/New_York), so every consumer sees current dates with no refresh job. Lakebase syncs the `*_base` tables, and the app does the same date math in its Postgres queries (`pt()` in `dapp/app.py`).
