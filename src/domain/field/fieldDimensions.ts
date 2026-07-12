export const MEN_FIELD_DIMENSIONS = {
  lengthYards: 110,
  widthYards: 60,
  goalLineFromEndYards: 15,
  goalMouthWidthYards: 2,
  goalDepthYards: 2.33,
  creaseRadiusYards: 3,
  restrainingLineFromGoalYards: 20,
  wingInsetFromSidelineYards: 10,
  wingAreaLengthYards: 20,
  centerMarkRadiusYards: 0.75,
} as const;

const normalizeX = (yards: number) => yards / MEN_FIELD_DIMENSIONS.lengthYards;
const normalizeY = (yards: number) => yards / MEN_FIELD_DIMENSIONS.widthYards;

const leftGoalX = normalizeX(MEN_FIELD_DIMENSIONS.goalLineFromEndYards);
const rightGoalX = 1 - leftGoalX;
const restrainingOffsetX = normalizeX(MEN_FIELD_DIMENSIONS.restrainingLineFromGoalYards);
const wingHalfLengthX = normalizeX(MEN_FIELD_DIMENSIONS.wingAreaLengthYards / 2);

export const MEN_FIELD_MARKINGS = {
  centerX: 0.5,
  centerY: 0.5,
  goalX: {
    left: leftGoalX,
    right: rightGoalX,
  },
  goalHalfWidthY: normalizeY(MEN_FIELD_DIMENSIONS.goalMouthWidthYards / 2),
  goalDepthX: normalizeX(MEN_FIELD_DIMENSIONS.goalDepthYards),
  creaseRadius: {
    x: normalizeX(MEN_FIELD_DIMENSIONS.creaseRadiusYards),
    y: normalizeY(MEN_FIELD_DIMENSIONS.creaseRadiusYards),
  },
  restrainingLineX: {
    left: leftGoalX + restrainingOffsetX,
    right: rightGoalX - restrainingOffsetX,
  },
  wingArea: {
    startX: 0.5 - wingHalfLengthX,
    endX: 0.5 + wingHalfLengthX,
    topLineY: normalizeY(MEN_FIELD_DIMENSIONS.wingInsetFromSidelineYards),
    bottomLineY: 1 - normalizeY(MEN_FIELD_DIMENSIONS.wingInsetFromSidelineYards),
  },
  centerMarkRadius: {
    x: normalizeX(MEN_FIELD_DIMENSIONS.centerMarkRadiusYards),
    y: normalizeY(MEN_FIELD_DIMENSIONS.centerMarkRadiusYards),
  },
} as const;

export const MEN_FIELD_ASPECT_RATIO =
  MEN_FIELD_DIMENSIONS.lengthYards / MEN_FIELD_DIMENSIONS.widthYards;
