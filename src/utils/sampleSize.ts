import type { ResearchProject } from '../types/research';
import { calculateDescriptiveSampleSize, calculatePowerSampleSize } from './stats';

const testTypeFor = (studyDesign: string): string => {
  if (studyDesign === 'descriptive') return 'descriptive_survey';
  if (studyDesign === 'correlational' || studyDesign === 'predictive') return 'correlation';
  if (studyDesign === 'single_group_pre_post') return 't_test_paired';
  return 't_test_independent';
};

// The sample the study plans to recruit: the value applied from the calculator,
// otherwise the same calculation from the saved settings. populationSize is the
// size of the population and is never the sample itself.
export const plannedSampleSize = (project: ResearchProject): number => {
  const settings = project.sampleSettings;
  if (settings.plannedSampleSize) return settings.plannedSampleSize;
  const testType = testTypeFor(project.studyDesign);
  const required = testType === 'descriptive_survey'
    ? calculateDescriptiveSampleSize(settings.populationSize, settings.marginOfError, settings.confidenceLevel)
    : calculatePowerSampleSize(testType, settings.marginOfError, settings.expectedPower, settings.expectedEffectSize, settings.groupsCount || 2);
  const groups = testType === 't_test_independent' ? 2 : 1;
  const recruited = Math.ceil(Math.ceil(required / (1 - (settings.expectedAttritionRate || 0))) / groups) * groups;
  return Number.isFinite(recruited) && recruited > 0 ? recruited : 60;
};

// Upper bound for one simulation run (1000 Monte Carlo iterations per run).
export const MAX_SIMULATION_SAMPLE = 1000;
