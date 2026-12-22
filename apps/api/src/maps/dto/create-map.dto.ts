export type MapRegion =
  | 'finland'
  | 'nordic'
  | 'usa'
  | 'australia-nz';

export class CreateMapDto {
  name: string;
  region?: MapRegion; // optional; default finland
}