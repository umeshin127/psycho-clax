export const FIELD_RENDER_CONFIG = {
  stagePadding: {
    desktopPx: 24,
    compactPx: 12,
    compactBreakpointPx: 640,
  },
  colors: {
    stageBackground: '#101b16',
    fieldBackground: '#3f7958',
    fieldStripe: 'rgba(255, 255, 255, 0.025)',
    boundary: '#f2f6ed',
    marking: '#e4eee3',
    secondaryMarking: '#c5d8c9',
    wingAreaFill: 'rgba(224, 238, 227, 0.09)',
    goal: '#ffd36a',
    goalNet: 'rgba(255, 211, 106, 0.2)',
  },
  lineWidth: {
    minPx: 2,
    maxPx: 4,
    referenceDivisor: 330,
    goalMultiplier: 1.35,
  },
} as const;
