# Neer Nambikkai (நீர் நம்பிக்கை, "trust in water")

A "GPay for drinking water" for coastal Tamil Nadu villages. A family can check whether today's tap water is safe, get warned the evening before it turns, book a can or tanker with simulated UPI, and file a complaint that is tracked until it is fixed. A village volunteer logs field-kit tests that update the whole village within seconds. The District Collector gets a map of every village, the lab samples that are running late, and complaint response times.

This is a front-end prototype for a hackathon demo. Payments, messages and syncing are all simulated. It makes no network calls apart from loading the Google Font.

## Run it

No build step and no dependencies.

- **Quickest:** open `index.html` in a browser.
- **Local server** (recommended, so fonts and file pickers behave like production):

  ```bash
  python3 -m http.server 8000
  ```

  Then open http://localhost:8000.

## Present it (3-minute demo)

Press **P** (or click **Present**) to start the guided demo. Use **→ / Space** to go forward, **←** to go back and **Esc** to exit. There are 14 captioned steps. Each step drives the real app: it pays, files a complaint, runs a volunteer sync, opens the officer view and pushes the scale simulator to 10 lakh households. A timer counts towards 3:00. **Reset demo** in the top bar restores the starting state.

## What's inside

| View | What it shows |
| --- | --- |
| Village app (phone) | Home status ring, 7-day salinity chart and tomorrow's forecast, test details with meters against BIS limits, alerts (push, WhatsApp, SMS), booking with UPI and a receipt, complaints with a ticket timeline, volunteer mode, impact |
| Officer view | Schematic village map with status markers, selected-village panel, villages tested this month, lab samples waiting, complaint response times, open complaints (hers appears live) |
| Under the hood | System map, data sources with how to access each, scale simulator with a "where it breaks first" panel |

Use **EN / தமிழ்** to switch every UI label.

## Editing the data (`data.js`)

All numbers live in `data.js`, and each one is wrapped in a helper:

```js
S(value, "where it comes from")   // "source": a published fact
A(value, "why we assumed this")   // "assumption": illustrative, editable
```

The app shows a chip next to each number: a solid **Source** chip or a dashed **Assumption** chip. Hover a chip to read its note.

Things you'll most likely want to edit:

- `persona`: name, age, saline days per week, can price and monthly spend.
- `villages`: each village's `reading` (`tds`, `chlorine`, `ph`, `fluoride`, `bacteria`), `testedDaysAgo`, `testedThisMonth`, households, and map position (`x`, `y` on a 600 × 420 schematic; `lp` places the label: `l`eft, `a`bove, `b`elow).
- `history.tds`: the 7-day salinity series for the home village, oldest first. `history.forecast` sets the simple trend-and-tide forecast.
- `limits`: safe limits from BIS IS 10500:2012. Status rules come from these: above the permissible limit or germs found is **Unsafe**, above the acceptable limit is **Caution**.
- `volunteerDefaults`: the values pre-filled in volunteer mode. Type unsafe values in the app to see the village turn red instead.
- `products`, `vendor`: can and tanker prices, vendor name.
- `labSamples`, `officerComplaints`, `responseTimes`: the officer dashboard.
- `impact`: the before and after numbers.
- `scale`: simulator defaults, cost assumptions and the district capacity numbers behind "where it breaks first".

UI wording in both languages is in `i18n.js`. Every key exists in both `en` and `ta`.

## Facts used (marked "Source")

- About 1.05 crore rural households in Tamil Nadu had tap connections (83.94%) at the time of the 2024 CAG audit of Jal Jeevan Mission.
- That audit found field testing kits were not used in any of the selected districts, and that the minimum of 55 litres per person per day was not met in the test-checked districts.
- About 17% of Tamil Nadu's groundwater blocks are overexploited. Coastal over-extraction can draw seawater into wells.
- Drinking water limits: BIS IS 10500:2012.

Everything else is an assumption: village readings, prices, forecasts, capacities and costs.

## Files

```
index.html   page shell
styles.css   all styling (Anek Tamil, system-font fallback)
data.js      every number, tagged source / assumption
i18n.js      English and Tamil UI labels
app.js       rendering, flows, presenter mode, simulator
```
