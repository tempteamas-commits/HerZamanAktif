export const POINT_RULES = Object.freeze({
  minimumExclusiveMovingSeconds: 1800,
  dailyActivityLimit: 2,
  pointsPerActivity: 1,
  activationTtlDays: 7,
  timezone: 'Europe/Istanbul',
});

const supportedSports = new Set(['RUNNING','CYCLING','PADEL','FITNESS']);
export type EligibilityInput = { movingTimeSeconds:number; sport:string | null; endedAt:Date; connectedAt:Date };
export function eligibility(input: EligibilityInput): { eligible:boolean; reason?:string } {
  if (input.endedAt < input.connectedAt) return { eligible:false, reason:'BEFORE_CONNECTION' };
  if (!input.sport || !supportedSports.has(input.sport)) return { eligible:false, reason:'UNSUPPORTED_SPORT' };
  if (input.movingTimeSeconds <= POINT_RULES.minimumExclusiveMovingSeconds) return { eligible:false, reason:'MOVING_TIME_NOT_OVER_1800' };
  return { eligible:true };
}

export function istanbulActivityDay(endedAt: Date): string {
  return new Intl.DateTimeFormat('en-CA',{ timeZone:POINT_RULES.timezone, year:'numeric', month:'2-digit', day:'2-digit' }).format(endedAt);
}
