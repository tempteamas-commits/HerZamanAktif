import { SportType } from '@prisma/client';
const mappings:Record<string,SportType>={Run:'RUNNING',VirtualRun:'RUNNING',TrailRun:'RUNNING',Ride:'CYCLING',VirtualRide:'CYCLING',MountainBikeRide:'CYCLING',GravelRide:'CYCLING',Padel:'PADEL',WeightTraining:'FITNESS',Workout:'FITNESS',Crossfit:'FITNESS'};
export const mapStravaSport=(sportType?:string,type?:string):SportType|null=>mappings[sportType??'']??mappings[type??'']??null;
