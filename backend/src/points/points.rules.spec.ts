import { eligibility, istanbulActivityDay } from './points.rules';

describe('point rules',()=>{
  const base={sport:'RUNNING',endedAt:new Date('2026-12-17T12:00:00Z'),connectedAt:new Date('2026-12-01T00:00:00Z')};
  it('rejects exactly 1800 seconds',()=>expect(eligibility({...base,movingTimeSeconds:1800})).toEqual({eligible:false,reason:'MOVING_TIME_NOT_OVER_1800'}));
  it('accepts 1801 seconds',()=>expect(eligibility({...base,movingTimeSeconds:1801})).toEqual({eligible:true}));
  it('rejects activity before connection',()=>expect(eligibility({...base,movingTimeSeconds:1801,endedAt:new Date('2026-11-30T23:59:59Z')})).toEqual({eligible:false,reason:'BEFORE_CONNECTION'}));
  it('rejects unsupported sports',()=>expect(eligibility({...base,movingTimeSeconds:1801,sport:'SWIMMING'})).toEqual({eligible:false,reason:'UNSUPPORTED_SPORT'}));
  it('assigns an activity ending after Istanbul midnight to the next day',()=>expect(istanbulActivityDay(new Date('2026-12-16T21:01:00Z'))).toBe('2026-12-17'));
});
