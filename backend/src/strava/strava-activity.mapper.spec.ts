import { mapStravaSport } from './strava-activity.mapper';
describe('Strava sport mapping',()=>{it.each([['Run','RUNNING'],['VirtualRide','CYCLING'],['Padel','PADEL'],['WeightTraining','FITNESS']])('maps %s to %s',(input,expected)=>expect(mapStravaSport(input)).toBe(expected));it('does not guess unknown sports',()=>expect(mapStravaSport('Swim')).toBeNull());});
