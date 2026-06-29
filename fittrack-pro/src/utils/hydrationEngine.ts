// Stage 1 - Baseline Hydration Target
export function calculateBaseline(weight_kg: number): number {
    const min_baseline_ml = 1500;
    const baseline_ml = weight_kg * 33;
    return Math.max(baseline_ml, min_baseline_ml);
}

// Stage 2 - Activity-Based Sweat Loss Adjustment
export function adjustForActivity(baseline_ml: number, workout_intensity: 'light' | 'moderate' | 'intense', duration_hours: number): number {
    let sweat_rate_ml_per_hour = 400; // default light

    if (workout_intensity === 'moderate') {
        sweat_rate_ml_per_hour = 700;
    } else if (workout_intensity === 'intense') {
        sweat_rate_ml_per_hour = 1200;
    }

    const fluid_loss = sweat_rate_ml_per_hour * duration_hours;
    return baseline_ml + fluid_loss;
}

// Stage 3 - Environmental Adjustment
// To avoid weather APIs, we take a categorical condition input from the UI
export type EnvironmentCondition = 'normal' | 'hot_humid' | 'high_altitude';

export function environmentalMultiplier(condition: EnvironmentCondition): number {
    let multiplier = 1.0;

    if (condition === 'hot_humid') {
        // Simulating >27C and >60% humidity
        multiplier += 0.20; 
    } else if (condition === 'high_altitude') {
        // Simulating >2500m
        multiplier += 0.10;
    }

    return Math.min(Math.max(multiplier, 1.0), 1.5);
}

// Stage 5.2 - Urine Color Calibration
// 1 = pale/hydrated, 8 = dark/dehydrated
export function adjustForUrineColor(daily_target_ml: number, urine_color_avg: number): number {
    if (urine_color_avg >= 5) {
        return daily_target_ml * 1.1; // bump target up 10%
    } else if (urine_color_avg <= 2) {
        return daily_target_ml * 0.95; // slightly reduce to prevent overhydration
    }
    return daily_target_ml;
}

// Top Level Orchestrator
export function runHydrationEngine(
    weight_kg: number,
    workouts: { intensity: 'light' | 'moderate' | 'intense', duration_hours: number }[],
    condition: EnvironmentCondition,
    recent_urine_color?: number
): number {
    // Stage 1
    let target = calculateBaseline(weight_kg);

    // Stage 2
    for (const workout of workouts) {
        target = adjustForActivity(target, workout.intensity, workout.duration_hours);
    }

    // Stage 3
    target = target * environmentalMultiplier(condition);

    // Stage 5.2
    if (recent_urine_color) {
        target = adjustForUrineColor(target, recent_urine_color);
    }

    return Math.round(target);
}

// ---------------------------------------------------------
// NEW: Time-Phased Sports Science Protocol (Pre/During/Post)
// ---------------------------------------------------------

export function preWorkoutHydration(weight_kg: number) {
    // 2-3 hours before: bulk pre-load
    const t_minus_180min_ml = weight_kg * 5; // ~5-7ml/kg
    // 10-20 minutes before: small top-up
    const t_minus_15min_ml = weight_kg * 2.5; // ~2-3ml/kg
    
    return [
        { window: "-180m", amount_ml: Math.round(t_minus_180min_ml), label: "Pre-load" },
        { window: "-15m", amount_ml: Math.round(t_minus_15min_ml), label: "Top-up" }
    ];
}

export function duringWorkoutHydration(sweat_rate_ml_per_hour: number, duration_min: number, intensity: string) {
    if (duration_min < 45 && intensity !== 'intense') return null;
    
    const replacement_fraction = 0.7; // ACSM range 0.6 - 0.8
    const target_during_ml = sweat_rate_ml_per_hour * (duration_min / 60) * replacement_fraction;
    
    const interval_min = 20;
    const num_intervals = Math.max(1, duration_min / interval_min);
    const ml_per_interval = target_during_ml / num_intervals;
    
    return {
        ml_per_interval: Math.round(ml_per_interval),
        interval_min,
        total_during_workout_ml: Math.round(target_during_ml)
    };
}

export function needsElectrolytes(duration_min: number, total_sweat_loss: number, isHot: boolean = false) {
    if (duration_min > 60 || total_sweat_loss > 1000 || isHot) {
        return true;
    }
    return false;
}

export function estimatePostWorkoutDeficit(sweat_rate_ml_per_hour: number, duration_min: number, fluid_intake_during_ml: number = 0) {
    const estimated_sweat_loss = sweat_rate_ml_per_hour * (duration_min / 60);
    const estimated_deficit = estimated_sweat_loss - fluid_intake_during_ml;
    return Math.max(estimated_deficit, 0);
}

export function calculateRehydrationTarget(net_fluid_deficit_ml: number) {
    // Sports science multiplier: 125-150% of measured deficit to account for ongoing urine production
    const rehydration_multiplier = 1.5;
    return net_fluid_deficit_ml * rehydration_multiplier;
}

export function scheduleRehydration(total_rehydration_target_ml: number, includes_electrolytes: boolean) {
    return [
        { window: "0-30m post", amount_ml: Math.round(total_rehydration_target_ml * 0.4), electrolytes: includes_electrolytes },
        { window: "30m-2hr post", amount_ml: Math.round(total_rehydration_target_ml * 0.4), electrolytes: includes_electrolytes },
        { window: "2-6hr post", amount_ml: Math.round(total_rehydration_target_ml * 0.2), electrolytes: false }
    ];
}

export function calculateSodiumReplacement(net_fluid_deficit_ml: number) {
    // Average sweat sodium concentration: 900mg/L
    return Math.round((net_fluid_deficit_ml / 1000) * 900);
}

export function generateProtocol(weight_kg: number, intensity: 'light' | 'moderate' | 'intense', duration_min: number, isHot: boolean = false) {
    let sweat_rate = 400;
    if (intensity === 'moderate') sweat_rate = 700;
    if (intensity === 'intense') sweat_rate = 1200;

    const pre = preWorkoutHydration(weight_kg);
    const during = duringWorkoutHydration(sweat_rate, duration_min, intensity);
    
    // Assume user didn't track fluid *during* perfectly for now, use 0 or standard replacement
    const fluid_during = during ? during.total_during_workout_ml : 0;
    
    const deficit = estimatePostWorkoutDeficit(sweat_rate, duration_min, fluid_during);
    const total_sweat = sweat_rate * (duration_min / 60);
    
    const target = calculateRehydrationTarget(deficit);
    const needsElec = needsElectrolytes(duration_min, total_sweat, isHot);
    
    const post = scheduleRehydration(target, needsElec);
    const sodium = needsElec ? calculateSodiumReplacement(deficit) : null;
    
    return {
        pre,
        during,
        post,
        sodium,
        total_recovery_ml: Math.round(target)
    };
}
