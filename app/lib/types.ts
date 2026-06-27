export type Scenario = "base" | "optimised" | "stressed";

export interface SliderState {
  occupancyPct: number;       // 0.5–1.0
  headcountWorkers: number;   // 400–1200
  headcountStaff: number;     // 250–800
  mealPrice: number;          // 0.70–1.30 (multiplier on base rate)
  monthsActuals: number;      // 1–12 (how many months of 2025 are confirmed)
}

export const DEFAULT_SLIDERS: SliderState = {
  occupancyPct: 0.92,
  headcountWorkers: 800,
  headcountStaff: 500,
  mealPrice: 1.0,
  monthsActuals: 12,
};

export interface NodeActuals {
  [year: string]: number;
}

export interface TreeNode {
  name: string;
  path: string;
  is_leaf: boolean;
  actuals: NodeActuals;
  children: TreeNode[];
  forecast?: NodeActuals;
  flagged?: boolean;
}

export interface DriverTables {
  catering: {
    rates: {
      standard_worker_meal_qar: number;
      staff_meal_qar: number;
      executive_dining_cover_qar: number;
      [key: string]: number;
    };
    escalation: string;
  };
  accommodation: {
    rates: {
      exec_villa_per_unit_per_month: number;
      exec_villa_units: number;
      staff_2share_per_bed_per_month: number;
      staff_beds_camp_b: number;
      worker_8share_per_bed_per_month: number;
      worker_beds_camp_c: number;
      worker_beds_camp_d: number;
      [key: string]: number;
    };
    escalation: string;
  };
  camp_services: {
    rates: { [key: string]: number };
    escalation: string;
  };
}

export interface ForecastConfig {
  category_escalation: Record<string, number>;
  contract_renewals: Record<string, number>;
  optimised_rates: {
    catering: Record<string, number>;
    accommodation: Record<string, number>;
  };
  stressed_premium: number;
  stressed_accommodation_renewal_spike: number;
  flagged_nodes: {
    catering: string[];
    accommodation: string[];
  };
}

export interface Commentary {
  node: string;
  flag_type: string;
  actual_2025_qar: number;
  rate_incumbent: number;
  rate_rfq: number;
  size_of_prize_qar: number;
  lever: string;
  draft_note: string;
}

export interface ForecastResult {
  [nodePath: string]: {
    [year: string]: number;
  };
}

export interface ScenarioForecasts {
  base: ForecastResult;
  optimised: ForecastResult;
  stressed: ForecastResult;
}
