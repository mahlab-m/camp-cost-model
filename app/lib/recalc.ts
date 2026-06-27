import { SliderState, DriverTables, ForecastResult } from "./types";

const FCST_YEARS = [2026, 2027, 2028, 2029, 2030];

/**
 * All forecast arithmetic — deterministic, no model call.
 * Mirrors the Excel Forecast tab formula logic.
 */
export function computeForecast(
  actuals: Record<string, Record<string, number>>,
  drivers: DriverTables,
  sliders: SliderState
): ForecastResult {
  const result: ForecastResult = {};
  const esc = sliders.escalationRate;
  const occ = sliders.occupancyPct;
  const hcW = sliders.headcountWorkers;
  const hcS = sliders.headcountStaff;
  const mealMult = sliders.mealPrice;

  const d = drivers;
  const ac = d.accommodation.rates;
  const cat = d.catering.rates;

  for (const node of Object.keys(actuals)) {
    const base2025 = actuals[node]["2025"] ?? 0;
    result[node] = {};

    for (let i = 0; i < FCST_YEARS.length; i++) {
      const yr = FCST_YEARS[i];
      const n = i + 1; // years from 2025

      let val = 0;

      // ── Housing Rent — volume × rate driver ───────────────────────────────
      if (node.includes("Housing") && node.includes("Rent")) {
        if (node.includes("Camp A")) {
          val = ac.exec_villa_units * ac.exec_villa_per_unit_per_month * 12 * Math.pow(1 + esc, n);
        } else if (node.includes("Camp B")) {
          val = ac.staff_beds_camp_b * ac.staff_2share_per_bed_per_month * 12 * Math.pow(1 + esc, n);
        } else if (node.includes("Camp C")) {
          val = ac.worker_beds_camp_c * ac.worker_8share_per_bed_per_month * 12 * Math.pow(1 + esc, n);
        } else if (node.includes("Camp D")) {
          val = ac.worker_beds_camp_d * ac.worker_8share_per_bed_per_month * 12 * Math.pow(1 + esc, n);
        }

      // ── Catering — headcount × meal rate × occupancy ────────────────────
      } else if (node.includes("Catering")) {
        const meals_day = 3;
        if (node.includes("Executive Dining")) {
          val = 200 * occ * cat.executive_dining_cover_qar * mealMult * meals_day * 365 * Math.pow(1 + esc, n);
        } else if (node.includes("Camp A") && node.includes("Staff")) {
          val = 200 * occ * cat.staff_meal_qar * mealMult * meals_day * 365 * Math.pow(1 + esc, n);
        } else if (node.includes("Camp B") && node.includes("Staff")) {
          val = hcS * occ * cat.staff_meal_qar * mealMult * meals_day * 365 * Math.pow(1 + esc, n);
        } else if (node.includes("Camp C")) {
          val = hcW * 0.75 * occ * cat.standard_worker_meal_qar * mealMult * meals_day * 365 * Math.pow(1 + esc, n);
        } else if (node.includes("Camp D")) {
          val = hcW * 0.25 * occ * cat.standard_worker_meal_qar * mealMult * meals_day * 365 * Math.pow(1 + esc, n);
        }

      // ── Everything else — actuals × escalation ───────────────────────────
      } else {
        val = base2025 * Math.pow(1 + esc, n);
      }

      result[node][String(yr)] = Math.round(val);
    }
  }
  return result;
}

/** Roll up a flat node→year map into L1 segment totals for charting. */
export function segmentTotals(
  actuals: Record<string, Record<string, number>>,
  forecast: ForecastResult
): Record<string, { year: number; actual?: number; forecast?: number }[]> {
  const segments: Record<string, Record<string, { actual?: number; forecast?: number }>> = {};

  for (const node of Object.keys(actuals)) {
    const seg = node.includes("Housing") ? "Housing"
      : node.includes("Catering") ? "Catering"
      : "Camp Services";

    if (!segments[seg]) segments[seg] = {};

    // actuals
    for (const [yr, val] of Object.entries(actuals[node])) {
      if (!segments[seg][yr]) segments[seg][yr] = {};
      segments[seg][yr].actual = (segments[seg][yr].actual ?? 0) + val;
    }
    // forecast
    if (forecast[node]) {
      for (const [yr, val] of Object.entries(forecast[node])) {
        if (!segments[seg][yr]) segments[seg][yr] = {};
        segments[seg][yr].forecast = (segments[seg][yr].forecast ?? 0) + val;
      }
    }
  }

  const result: Record<string, { year: number; actual?: number; forecast?: number }[]> = {};
  for (const [seg, yrs] of Object.entries(segments)) {
    result[seg] = Object.entries(yrs)
      .map(([yr, vals]) => ({ year: Number(yr), ...vals }))
      .sort((a, b) => a.year - b.year);
  }
  return result;
}

/** Total camp cost per year (actuals + forecast combined). */
export function totalByYear(
  actuals: Record<string, Record<string, number>>,
  forecast: ForecastResult
): { year: number; actual?: number; forecast?: number }[] {
  const byYear: Record<number, { actual?: number; forecast?: number }> = {};

  for (const node of Object.keys(actuals)) {
    for (const [yr, val] of Object.entries(actuals[node])) {
      const y = Number(yr);
      byYear[y] = byYear[y] ?? {};
      byYear[y].actual = (byYear[y].actual ?? 0) + val;
    }
    if (forecast[node]) {
      for (const [yr, val] of Object.entries(forecast[node])) {
        const y = Number(yr);
        byYear[y] = byYear[y] ?? {};
        byYear[y].forecast = (byYear[y].forecast ?? 0) + val;
      }
    }
  }

  return Object.entries(byYear)
    .map(([yr, vals]) => ({ year: Number(yr), ...vals }))
    .sort((a, b) => a.year - b.year);
}
