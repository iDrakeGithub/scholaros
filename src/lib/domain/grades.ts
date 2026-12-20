export type AssessmentRecord = {
  id: string;
  title: string;
  subject_id: string;
  assessment_date?: string | null;
  score: number | null;
  max_score: number | null;
  weight: number | null;
  completed: boolean;
};

export type GradeSummary = {
  percentage: number | null;
  method: "weighted" | "simple" | "simple_incomplete_weights" | "none";
  completedCount: number;
  excludedCount: number;
  weightTotal: number;
};

export function calculateGradeSummary(records: AssessmentRecord[]): GradeSummary {
  const eligible = records.filter((item) => item.completed && item.score !== null && item.max_score !== null && item.max_score > 0 && item.score >= 0 && item.score <= item.max_score);
  const excludedCount = records.length - eligible.length;
  if (!eligible.length) return { percentage: null, method: "none", completedCount: 0, excludedCount, weightTotal: 0 };

  const hasWeights = eligible.some((item) => item.weight !== null && item.weight > 0);
  const allWeighted = eligible.every((item) => item.weight !== null && item.weight > 0);
  if (hasWeights && allWeighted) {
    const weightTotal = eligible.reduce((sum, item) => sum + (item.weight as number), 0);
    const weightedSum = eligible.reduce((sum, item) => sum + ((item.score as number) / (item.max_score as number)) * 100 * (item.weight as number), 0);
    return { percentage: weightedSum / weightTotal, method: "weighted", completedCount: eligible.length, excludedCount, weightTotal };
  }

  const simpleAverage = eligible.reduce((sum, item) => sum + ((item.score as number) / (item.max_score as number)) * 100, 0) / eligible.length;
  return {
    percentage: simpleAverage,
    method: hasWeights ? "simple_incomplete_weights" : "simple",
    completedCount: eligible.length,
    excludedCount,
    weightTotal: eligible.reduce((sum, item) => sum + (item.weight ?? 0), 0)
  };
}

export function calculateScenarioGrade(
  completed: AssessmentRecord[],
  upcoming: Array<{ max_score: number; weight: number | null; projected_score: number }>
) {
  const validUpcoming = upcoming.filter((item) => item.max_score > 0 && item.projected_score >= 0 && item.projected_score <= item.max_score);
  const current = calculateGradeSummary(completed);
  if (current.percentage === null || !validUpcoming.length) return { percentage: null, method: current.method, message: "Add completed assessments and a valid upcoming assessment to calculate a scenario." };

  const completedEligible = completed.filter((item) => item.completed && item.score !== null && item.max_score !== null && item.max_score > 0);
  const allHaveWeights = [...completedEligible, ...validUpcoming].every((item) => item.weight !== null && item.weight > 0);
  const noWeights = [...completedEligible, ...validUpcoming].every((item) => item.weight === null || item.weight === 0);
  if (!allHaveWeights && !noWeights) {
    return { percentage: null, method: "mixed", message: "Use a consistent weighting scheme for completed and upcoming assessments before modelling this scenario." };
  }
  if (allHaveWeights) {
    const items = [
      ...completedEligible.map((item) => ({ percent: (item.score as number) / (item.max_score as number) * 100, weight: item.weight as number })),
      ...validUpcoming.map((item) => ({ percent: item.projected_score / item.max_score * 100, weight: item.weight as number }))
    ];
    const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
    return { percentage: items.reduce((sum, item) => sum + item.percent * item.weight, 0) / totalWeight, method: "weighted", message: "Scenario uses the supplied assessment weights." };
  }
  const values = [
    ...completedEligible.map((item) => (item.score as number) / (item.max_score as number) * 100),
    ...validUpcoming.map((item) => item.projected_score / item.max_score * 100)
  ];
  return { percentage: values.reduce((sum, value) => sum + value, 0) / values.length, method: "simple", message: "Scenario uses a simple average because no assessment weights were supplied." };
}

export function formatPercent(value: number | null) {
  return value === null ? "—" : `${value.toFixed(1)}%`;
}

export function estimateHistoricalTrend(records: AssessmentRecord[]) {
  const valid = records
    .filter((item) => item.completed && item.score !== null && item.max_score !== null && item.max_score > 0 && item.score >= 0 && item.score <= item.max_score)
    .sort((a, b) => new Date(a.assessment_date ?? "1970-01-01").getTime() - new Date(b.assessment_date ?? "1970-01-01").getTime());
  if (valid.length < 3) return { percentage: null, sampleSize: valid.length, message: "At least three completed assessments are needed for a basic trend estimate." };
  const values = valid.map((item) => (item.score as number) / (item.max_score as number) * 100);
  const n = values.length;
  const meanX = (n - 1) / 2;
  const meanY = values.reduce((sum, value) => sum + value, 0) / n;
  const numerator = values.reduce((sum, value, index) => sum + (index - meanX) * (value - meanY), 0);
  const denominator = values.reduce((sum, _, index) => sum + (index - meanX) ** 2, 0);
  const slope = denominator === 0 ? 0 : numerator / denominator;
  const estimate = Math.min(100, Math.max(0, meanY + slope * ((n - 1) - meanX + 1)));
  return { percentage: estimate, sampleSize: n, message: "Simple linear trend across completed assessment percentages. It is not a guaranteed grade prediction and does not account for assessment difficulty or changes in weighting." };
}
