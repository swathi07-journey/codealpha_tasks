export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type Goal = 'lose_weight' | 'maintain' | 'gain_weight';

export interface UserProfileParams {
  age: number;
  sex: 'male' | 'female';
  weight: number; // in kg
  height: number; // in cm
  activity: ActivityLevel;
  goal: Goal;
  goalRate: number; // kg per week
}

export interface MacroTargets {
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
}

/**
 * Stage 1: TDEE & Target Calculation
 * Implements Mifflin-St Jeor equation and dynamically splits macros
 */
export const calculateTDEEAndMacros = (user: UserProfileParams, overriddenCalories?: number): MacroTargets => {
  // 1.1 BMR (Mifflin-St Jeor)
  let bmr = (10 * user.weight) + (6.25 * user.height) - (5 * user.age);
  bmr = user.sex === 'male' ? bmr + 5 : bmr - 161;

  // 1.2 TDEE
  const multipliers: Record<ActivityLevel, number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9
  };
  const tdee = bmr * (multipliers[user.activity] || 1.2);

  // 1.3 Calorie Target
  let targetCalories = tdee;
  
  if (overriddenCalories && overriddenCalories > 0) {
      targetCalories = overriddenCalories;
  } else {
      const weeklyDelta = user.goalRate * 7700;
      const dailyDelta = weeklyDelta / 7;

      if (user.goal === 'lose_weight') {
        targetCalories = tdee - Math.abs(dailyDelta);
      } else if (user.goal === 'gain_weight') {
        targetCalories = tdee + Math.abs(dailyDelta);
      }

      // Safety floor
      const minSafeCalories = user.sex === 'male' ? 1500 : 1200;
      targetCalories = Math.max(targetCalories, minSafeCalories);
  }

  // 1.4 Macro Split
  const proteinPerKg = user.goal === 'lose_weight' ? 2.2 : (user.goal === 'gain_weight' ? 1.8 : 2.0);
  const proteinG = user.weight * proteinPerKg;
  const proteinKcal = proteinG * 4;

  const fatKcal = targetCalories * 0.25; // 25% from fat
  const fatG = fatKcal / 9;

  const carbKcal = targetCalories - proteinKcal - fatKcal;
  const carbG = Math.max(0, carbKcal / 4); // avoid negative carbs

  return {
    calories: Math.round(targetCalories),
    protein: Math.round(proteinG),
    fat: Math.round(fatG),
    carbs: Math.round(carbG)
  };
};

/**
 * Stage 4: Adaptive Adjustment - Part 1
 * Computes Exponential Moving Average of weight to smooth fluctuations
 */
export const computeWeeklyEMA = (weights: {date: string, weight: number}[]): number => {
    if (weights.length === 0) return 0;
    
    // Sort chronologically (oldest first)
    const sorted = [...weights].sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    const alpha = 0.2; // Smoothing factor
    let ema = sorted[0].weight;
    
    for (let i = 1; i < sorted.length; i++) {
        ema = (alpha * sorted[i].weight) + ((1 - alpha) * ema);
    }
    
    return ema;
}

/**
 * Stage 4: Adaptive Adjustment - Part 2
 * Adjusts daily calorie target based on variance between expected vs actual weight change
 */
export const adjustDailyCalories = (
    currentDailyCalories: number, 
    actualWeeklyChange: number, 
    expectedWeeklyChange: number,
    tdee: number,
    sex: 'male' | 'female'
): number => {
    // actual change: e.g. -0.2 (lost 0.2kg). Expected: -0.5.
    // discrepancy = -0.2 - (-0.5) = +0.3 (did not lose enough weight)
    const discrepancy = actualWeeklyChange - expectedWeeklyChange;
    
    // Rule of thumb: ~7700 kcal ≈ 1kg, so convert the weekly gap into a daily kcal correction
    const weeklyCalorieCorrection = discrepancy * 7700;
    const dailyCalorieCorrection = weeklyCalorieCorrection / 7;
    
    // Dampen the correction so you don't overcorrect off one noisy week (50% damping factor)
    const adjustment = dailyCalorieCorrection * 0.5;
    
    // If discrepancy is positive (didn't lose enough, or gained too much), 
    // adjustment is positive. Wait, if we didn't lose enough weight, we need to SUBTRACT calories.
    // Let's re-verify:
    // actual = -0.2, expected = -0.5
    // discrepancy = +0.3
    // adjustment = +330 kcal. 
    // If we add this to target, target goes UP. But we want it to go DOWN!
    // So newTarget = currentDailyCalories - adjustment!
    let newTarget = currentDailyCalories - adjustment;
    
    const minSafeCalories = sex === 'male' ? 1500 : 1200;
    
    // Clamp to safe bounds
    newTarget = Math.max(minSafeCalories, Math.min(newTarget, tdee * 1.4));
    
    return Math.round(newTarget);
}
