export type ClayFinishId =
  | 'warm-clay'
  | 'studio-gray'
  | 'terracotta'
  | 'rim-silhouette';

export type CameraPresetId =
  | 'hero'
  | 'left-profile'
  | 'front'
  | 'rear'
  | 'head-neck'
  | 'limbs';

export type DockTabId = 'clay' | 'views' | 'guides' | 'lighting';

export type ReferenceFocusId =
  | 'breed-standards'
  | 'coat-genetics'
  | 'biomechanics';

export interface GuideSettings {
  squareFrame: boolean;
  ruleOfThirds: boolean;
  jointAngles: boolean;
  landmarks: boolean;
}

export interface LightingSettings {
  keyAzimuth: number; // degrees 0-360
  keyElevation: number; // degrees 15-75
  rimIntensity: number; // 0.2 - 2.0
}

export interface AnatomicalLandmark {
  id: string;
  name: string;
  region: string;
  position: [number, number, number];
  measurement: string;
  conformationNote: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface EquineReferenceResponse {
  answer: string;
  sources: GroundingSource[];
  query: string;
  focus: ReferenceFocusId;
}

export interface CameraPresetConfig {
  id: CameraPresetId;
  label: string;
  shortcut: string;
  position: [number, number, number];
  target: [number, number, number];
}

export const CAMERA_PRESETS: CameraPresetConfig[] = [
  {
    id: 'hero',
    label: '3/4 Hero',
    shortcut: '1',
    position: [2.65, 1.52, 2.35],
    target: [0, 1.08, 0.14],
  },
  {
    id: 'left-profile',
    label: 'Profile',
    shortcut: '2',
    position: [3.65, 1.18, 0.14],
    target: [0, 1.08, 0.14],
  },
  {
    id: 'front',
    label: 'Front',
    shortcut: '3',
    position: [0.0, 1.16, 3.65],
    target: [0, 1.08, 0.2],
  },
  {
    id: 'rear',
    label: 'Rear',
    shortcut: '4',
    position: [0.0, 1.18, -3.55],
    target: [0, 1.06, -0.08],
  },
  {
    id: 'head-neck',
    label: 'Head & Neck',
    shortcut: '5',
    position: [1.32, 1.88, 1.72],
    target: [0, 1.72, 0.98],
  },
  {
    id: 'limbs',
    label: 'Limbs',
    shortcut: '6',
    position: [1.85, 0.56, 0.72],
    target: [0, 0.44, 0.08],
  },
];

export interface ClayFinishSpec {
  id: ClayFinishId;
  label: string;
  swatch: string;
  bodyColor: number;
  bodyRoughness: number;
  bodyMetalness: number;
  bodySheen: number;
  bodySheenColor: number;
  hoofColor: number;
  hoofRoughness: number;
  hairColor: number;
  hairRoughness: number;
  eyeColor: number;
  eyeRoughness: number;
  bumpScale: number;
}

export const CLAY_FINISHES: ClayFinishSpec[] = [
  {
    id: 'warm-clay',
    label: 'Chavant Clay',
    swatch: '#C8B19B',
    bodyColor: 0xcab49e,
    bodyRoughness: 0.68,
    bodyMetalness: 0.02,
    bodySheen: 0.25,
    bodySheenColor: 0xe6d4c3,
    hoofColor: 0x8b7766,
    hoofRoughness: 0.42,
    hairColor: 0xbaa38c,
    hairRoughness: 0.78,
    eyeColor: 0x4d3f35,
    eyeRoughness: 0.18,
    bumpScale: 0.0028,
  },
  {
    id: 'studio-gray',
    label: 'Sculpt Gray',
    swatch: '#A7A49E',
    bodyColor: 0xa8a59f,
    bodyRoughness: 0.62,
    bodyMetalness: 0.04,
    bodySheen: 0.2,
    bodySheenColor: 0xd0cec9,
    hoofColor: 0x6f6c67,
    hoofRoughness: 0.36,
    hairColor: 0x97948e,
    hairRoughness: 0.76,
    eyeColor: 0x3b3936,
    eyeRoughness: 0.16,
    bumpScale: 0.0022,
  },
  {
    id: 'terracotta',
    label: 'Terracotta',
    swatch: '#B9785C',
    bodyColor: 0xbc7b5e,
    bodyRoughness: 0.74,
    bodyMetalness: 0.01,
    bodySheen: 0.18,
    bodySheenColor: 0xdba58b,
    hoofColor: 0x7a4c38,
    hoofRoughness: 0.46,
    hairColor: 0xa96b50,
    hairRoughness: 0.84,
    eyeColor: 0x44291f,
    eyeRoughness: 0.2,
    bumpScale: 0.0036,
  },
  {
    id: 'rim-silhouette',
    label: 'Bronze Check',
    swatch: '#635952',
    bodyColor: 0x5c534c,
    bodyRoughness: 0.44,
    bodyMetalness: 0.32,
    bodySheen: 0.35,
    bodySheenColor: 0xc5a889,
    hoofColor: 0x3a332e,
    hoofRoughness: 0.24,
    hairColor: 0x4f4640,
    hairRoughness: 0.58,
    eyeColor: 0x221d1a,
    eyeRoughness: 0.12,
    bumpScale: 0.0016,
  },
];

export const ANATOMICAL_LANDMARKS: AnatomicalLandmark[] = [
  {
    id: 'poll',
    name: 'Poll (Occipital Crest)',
    region: 'Head & Neck',
    position: [0, 2.13, 1.07],
    measurement: 'Head 0.60 m · 2:1 Neck Ratio',
    conformationNote:
      'Highest cranial point between the ears; allows clean flexion at the atlanto-occipital joint without throatlatch crowding.',
  },
  {
    id: 'withers',
    name: 'Withers (T4–T6)',
    region: 'Topline',
    position: [0, 1.58, 0.36],
    measurement: '1.58 m · 15.2 hh',
    conformationNote:
      'Primary height benchmark defining the 1:1 square ideal relative to body length and anchoring the nuchal ligament.',
  },
  {
    id: 'point-of-shoulder',
    name: 'Point of Shoulder',
    region: 'Forehand',
    position: [0.18, 1.15, 0.77],
    measurement: '48° Scapular Slope',
    conformationNote:
      'Greater tubercle of the humerus marking the cranial end of the 1.58 m body-length axis and shock-absorbing shoulder layback.',
  },
  {
    id: 'elbow',
    name: 'Elbow (Olecranon)',
    region: 'Forelimb',
    position: [0.165, 0.90, 0.44],
    measurement: 'Heart Girth 0.77 m Depth',
    conformationNote:
      'Positioned beneath the front of the withers, establishing balanced 50/50 chest depth to leg clearance.',
  },
  {
    id: 'carpus',
    name: 'Carpus (Knee)',
    region: 'Forelimb',
    position: [0.145, 0.49, 0.46],
    measurement: 'Mid-Limb Axis · 0.49 m',
    conformationNote:
      'Clean, flat anterior carpal plane aligned squarely beneath the forearm and directly above the vertical cannon column.',
  },
  {
    id: 'fore-pastern',
    name: 'Fore Fetlock & Pastern',
    region: 'Lower Limb',
    position: [0.14, 0.195, 0.445],
    measurement: '48° Hoof-Pastern Axis',
    conformationNote:
      'Matches the 48° shoulder slope with an unbroken straight line running from pastern through coronet to hoof wall.',
  },
  {
    id: 'croup',
    name: 'Croup (Tuber Sacrale)',
    region: 'Hindquarters',
    position: [0, 1.55, -0.52],
    measurement: '1.55 m · Level Balance',
    conformationNote:
      'Fractionally below wither height for natural uphill balance and broad gluteal propulsion.',
  },
  {
    id: 'stifle',
    name: 'Stifle Joint',
    region: 'Hindlimb',
    position: [0.175, 0.97, -0.37],
    measurement: 'Flank Tuck · 0.96 m',
    conformationNote:
      'True equine knee tucked smoothly into the flank crease, driving femoral extension and engagement.',
  },
  {
    id: 'hock',
    name: 'Hock (Tarsus)',
    region: 'Hindlimb',
    position: [0.155, 0.545, -0.71],
    measurement: 'Plumb Under Buttock',
    conformationNote:
      'Angular tarsal joint positioned along the vertical plumb line descending from the point of the buttock.',
  },
];
