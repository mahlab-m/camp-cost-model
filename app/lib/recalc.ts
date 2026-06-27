import { SliderState, DriverTables, ForecastResult, ForecastConfig, ScenarioForecasts, Scenario } from "./types";

const FCST_YEARS = [2026, 2027, 2028, 2029, 2030];

// ── Category classification ────────────────────────────────────────────────────

function nodeCategory(node: string): keyof ForecastConfig["category_escalation"] {
  if ((node.includes("Housing") || node.includes("Rent")) && !node.includes("Catering")) return "accommodation";
  if (node.includes("Catering")) return "catering";
  if (node.includes("Maintenance")) return "maintenance";
  if (node.includes("Utilities")) return "utilities";
  return "services";
}

// ── Rate helpers ───────────────────────────────────────────────────────────────

function cateringRate(
  node: string,
  drivers: DriverTables,
  config: ForecastConfig,
  scenario: Scenario,
  yr: number
): { rate: number; volume: number } {
  const renewalYr = config.contract_renewals["catering"] ?? 2026;
  const isFlagged = config.flagged_nodes.catering.includes(node);
  const useRFQ = scenario === "optimised" && isFlagged && yr >= renewalYr;

  const rates = useRFQ ? config.optimised_rates.catering : drivers.catering.rates;
  const esc = config.category_escalation["catering"] + (scenario === "stressed" ? config.stressed_premium : 0);

  // Years of escalation from the rate base year
  const baseYr = useRFQ ? renewalYr : 2025;
  const escFactor = Math.pow(1 + esc, yr - baseYr);

  if (node.includes("Executive Dining")) {
    return { rate: rates.executive_dining_cover_qar * escFactor, volume: 0 };
  }
  if (node.includes("Staff")) {
    return { rate: rates.staff_meal_qar * escFactor, volume: 0 };
  }
  return { rate: rates.standard_worker_meal_qar * escFactor, volume: 0 };
}

function accommodationRate(
  node: string,
  drivers: DriverTables,
  config: ForecastConfig,
  scenario: Scenario,
  yr: number
): number {
  const renewalYr = config.contract_renewals["accommodation"] ?? 2027;
  const isFlagged = config.flagged_nodes.accommodation.includes(node);
  const useRFQ = scenario === "optimised" && isFlagged && yr >= renewalYr;

  const accRates = drivers.accommodation.rates;
  const optRates = config.optimised_rates.accommodation;

  const baseEsc = config.category_escalation["accommodation"];
  const esc = scenario === "stressed"
    ? baseEsc + config.stressed_premium + (yr === renewalYr ? config.stressed_accommodation_renewal_spike : 0)
    : baseEsc;

  const baseYr = useRFQ ? renewalYr : 2025;
  const escFactor = Math.pow(1 + esc, yr - baseYr);

  if (node.includes("Camp A")) {
    const base = useRFQ ? optRates.exec_villa_per_unit_per_month : accRates.exec_villa_per_unit_per_month;
    return base * escFactor;
  }
  if (node.includes("Camp B")) {
    const base = useRFQ ? optRates.staff_2share_per_bed_per_month : accRates.staff_2share_per_bed_per_month;
    return base * escFactor;
  }
  // Camp C or D
  const base = useRFQ ? optRates.worker_8share_per_bed_per_month : accRates.worker_8share_per_bed_per_month;
  return base * escFactor;
}

// ── Core node forecast ─────────────────────────────────────────────────────────

function forecastNode(
  node: string,
  base2025: number,
  drivers: DriverTables,
  config: ForecastConfig,
  sliders: SliderState,
  scenario: Scenario,
  yr: number
): number {
  const occ = sliders.occupancyPct;
  const hcW = sliders.headcountWorkers;
  const hcS = sliders.headcountStaff;
  const mealMult = sliders.mealPrice;
  const meals = 3;
  const ac = drivers.accommodation.rates;

  // ── Housing Rent ───────────────────────────────────────────────────────────
  if (node.includes("Housing") && node.includes("Rent")) {
    const rate = accommodationRate(node, drivers, config, scenario, yr);
    if (node.includes("Camp A")) return Math.round(ac.exec_villa_units * rate * 12);
    if (node.includes("Camp B")) return Math.round(ac.staff_beds_camp_b * rate * 12);
    if (node.includes("Camp C")) return Math.round(ac.worker_beds_camp_c * rate * 12);
    if (node.includes("Camp D")) return Math.round(ac.worker_beds_camp_d * rate * 12);
  }

  // ── Catering ──────────────────────────────────────────────────────────────
  if (node.includes("Catering")) {
    const { rate } = cateringRate(node, drivers, config, scenario, yr);
    if (node.includes("Executive Dining")) {
      return Math.round(200 * occ * rate * mealMult * meals * 365);
    }
    if (node.includes("Camp A") && node.includes("Staff")) {
      return Math.round(200 * occ * rate * mealMult * meals * 365);
    }
    if (node.includes("Camp B") && node.includes("Staff")) {
      return Math.round(hcS * occ * rate * mealMult * meals * 365);
    }
    if (node.includes("Camp C")) {
      return Math.round(hcW * 0.75 * occ * rate * mealMult * meals * 365);
    }
    if (node.includes("Camp D")) {
      return Math.round(hcW * 0.25 * occ * rate * mealMult * meals * 365);
    }
  }

  // ── Default — category-aware escalation on actuals base ───────────────────
  const cat = nodeCategory(node);
  const esc = config.category_escalation[cat] + (scenario === "stressed" ? config.stressed_premium : 0);
  return Math.round(base2025 * Math.pow(1 + esc, yr - 2025));
}

// ── 2025 partial-year estimate ────────────────────────────────────────────────

/**
 * When monthsActuals < 12, 2025 is an estimate:
 *   2025E = (confirmed YTD) + (driver-projected remaining months)
 *
 * YTD = annual_2025_actual × (months / 12)   [assumes even monthly distribution]
 * Remaining = (base_2026_forecast / 12) × (12 - months)
 */
export function compute2025Estimate(
  actuals: Record<string, Record<string, number>>,
  baseForecasts: ForecastResult,
  monthsActuals: number
): Record<string, number> {
  const result: Record<string, number> = {};
  for (const node of Object.keys(actuals)) {
    const annual2025 = actuals[node]["2025"] ?? 0;
    if (monthsActuals >= 12) {
      result[node] = annual2025;
    } else {
      const ytd = annual2025 * (monthsActuals / 12);
      const driver2026 = baseForecasts[node]?.["2026"] ?? annual2025;
      const remaining = (driver2026 / 12) * (12 - monthsActuals);
      result[node] = Math.round(ytd + remaining);
    }
  }
  return result;
}

// ── Main export ────────────────────────────────────────────────────────────────

export function computeScenario(
  scenario: Scenario,
  actuals: Record<string, Record<string, number>>,
  drivers: DriverTables,
  config: ForecastConfig,
  sliders: SliderState
): ForecastResult {
  const result: ForecastResult = {};

  for (const node of Object.keys(actuals)) {
    const base2025 = actuals[node]["2025"] ?? 0;
    result[node] = {};
    for (const yr of FCST_YEARS) {
      result[node][String(yr)] = forecastNode(node, base2025, drivers, config, sliders, scenario, yr);
    }
  }
  return result;
}

export function computeAllScenarios(
  actuals: Record<string, Record<string, number>>,
  drivers: DriverTables,
  config: ForecastConfig,
  sliders: SliderState
): ScenarioForecasts {
  return {
    base: computeScenario("base", actuals, drivers, config, sliders),
    optimised: computeScenario("optimised", actuals, drivers, config, sliders),
    stressed: computeScenario("stressed", actuals, drivers, config, sliders),
  };
}

// ── Chart helpers ─────────────────────────────────────────────────────────────

/** Segment totals for the overview chart, supporting multiple scenarios. */
export function segmentTotals(
  actuals: Record<string, Record<string, number>>,
  scenarios: Partial<ScenarioForecasts>
): Record<string, { year: number; actual?: number; base?: number; optimised?: number; stressed?: number }[]> {
  const segs: Record<string, Record<number, Record<string, number>>> = {};

  function addToSeg(node: string, yr: number, key: string, val: number) {
    const seg = node.includes("Housing") ? "Housing"
      : node.includes("Catering") ? "Catering"
      : "Camp Services";
    if (!segs[seg]) segs[seg] = {};
    if (!segs[seg][yr]) segs[seg][yr] = {};
    segs[seg][yr][key] = (segs[seg][yr][key] ?? 0) + val;
  }

  for (const node of Object.keys(actuals)) {
    for (const [yr, val] of Object.entries(actuals[node])) {
      addToSeg(node, Number(yr), "actual", val);
    }
    for (const [sc, fcst] of Object.entries(scenarios) as [string, ForecastResult][]) {
      if (!fcst?.[node]) continue;
      for (const [yr, val] of Object.entries(fcst[node])) {
        addToSeg(node, Number(yr), sc, val);
      }
    }
  }

  const result: Record<string, { year: number; actual?: number; base?: number; optimised?: number; stressed?: number }[]> = {};
  for (const [seg, yrs] of Object.entries(segs)) {
    result[seg] = Object.entries(yrs)
      .map(([yr, vals]) => ({ year: Number(yr), ...vals } as { year: number; actual?: number; base?: number; optimised?: number; stressed?: number }))
      .sort((a, b) => a.year - b.year);
  }
  return result;
}

/** Grand total by year across all nodes, for all scenarios. */
export function totalByYear(
  actuals: Record<string, Record<string, number>>,
  scenarios: Partial<ScenarioForecasts>,
  estimate2025?: Record<string, number>
): { year: number; actual?: number; base?: number; optimised?: number; stressed?: number }[] {
  const byYear: Record<number, Record<string, number>> = {};

  for (const node of Object.keys(actuals)) {
    for (const [yr, val] of Object.entries(actuals[node])) {
      const y = Number(yr);
      byYear[y] = byYear[y] ?? {};
      // If partial year and this is 2025, use estimate
      const displayVal = (y === 2025 && estimate2025) ? (estimate2025[node] ?? val) : val;
      byYear[y]["actual"] = (byYear[y]["actual"] ?? 0) + displayVal;
    }
    for (const [sc, fcst] of Object.entries(scenarios) as [string, ForecastResult][]) {
      if (!fcst?.[node]) continue;
      for (const [yr, val] of Object.entries(fcst[node])) {
        const y = Number(yr);
        byYear[y] = byYear[y] ?? {};
        byYear[y][sc] = (byYear[y][sc] ?? 0) + val;
      }
    }
  }

  return Object.entries(byYear)
    .map(([yr, vals]) => ({ year: Number(yr), ...vals } as { year: number; actual?: number; base?: number; optimised?: number; stressed?: number }))
    .sort((a, b) => a.year - b.year);
}

// Keep legacy export for CostTree node delta display
export function computeForecast(
  actuals: Record<string, Record<string, number>>,
  drivers: DriverTables,
  sliders: SliderState,
  config?: ForecastConfig
): ForecastResult {
  if (!config) {
    // Fallback: flat escalation (used during loading before config arrives)
    const esc = 0.035;
    const result: ForecastResult = {};
    for (const node of Object.keys(actuals)) {
      result[node] = {};
      for (const yr of FCST_YEARS) {
        result[node][String(yr)] = Math.round((actuals[node]["2025"] ?? 0) * Math.pow(1 + esc, yr - 2025));
      }
    }
    return result;
  }
  return computeScenario("base", actuals, drivers, config, sliders);
}
