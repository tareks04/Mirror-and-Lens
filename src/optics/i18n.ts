import type {
  ImageNatureType,
  ImageOrientation,
  ImageSizeCategory,
  OpticalElementType,
  OpticsResult,
  PositionCaseId,
} from './opticsMath';

export type Language = 'en' | 'bn';

export interface TranslationBundle {
  appName: string;
  navBench: string;
  navGuide: string;
  cameraLabel: string;
  viewPerspective: string;
  viewFront: string;
  viewTop: string;
  dragHint: string;
  hideControls: string;
  showControls: string;
  elements: Record<OpticalElementType, string>;
  elementShort: Record<OpticalElementType, string>;
  presetsTitle: string;
  presets: Record<Exclude<PositionCaseId, 'any-distance'>, string>;
  anyDistanceNote: string;
  sliders: {
    objectDistance: string;
    focalLength: string;
    objectHeight: string;
    unitCm: string;
  };
  toggles: {
    rays: string;
    animateRays: string;
    labels: string;
    screen: string;
  };
  readout: {
    title: string;
    locationLabel: string;
    natureLabel: string;
    sizeLabel: string;
    imageDistLabel: string;
    magnificationLabel: string;
    imageHeightLabel: string;
    formulaLabel: string;
    infinityValue: string;
    dragTip: string;
  };
  locations: Record<OpticsResult['locationKey'], string>;
  natures: Record<ImageNatureType, string>;
  orientations: Record<ImageOrientation, string>;
  sizes: Record<ImageSizeCategory, string>;
  objectPositions: Record<PositionCaseId, string>;
  canvasLabels: {
    object: string;
    imageReal: string;
    imageVirtual: string;
    pole: string;
    opticalCenter: string;
  };
  guide: {
    title: string;
    subtitle: string;
    close: string;
    rayRulesTitle: string;
    rayRules: Array<{ title: string; desc: string; colorClass: string }>;
    tableTitle: string;
    columns: {
      element: string;
      objectPos: string;
      imageLoc: string;
      nature: string;
      size: string;
    };
    rows: Array<{
      element: string;
      objectPos: string;
      imageLoc: string;
      nature: string;
      size: string;
    }>;
  };
}

export const TRANSLATIONS: Record<Language, TranslationBundle> = {
  en: {
    appName: 'Optica 3d "Tarek"',
    navBench: 'Optical Bench',
    navGuide: 'Ray Guide',
    cameraLabel: 'Camera',
    viewPerspective: '3D Orbit',
    viewFront: 'Side 2D',
    viewTop: 'Top View',
    dragHint: 'Drag the object arrow along the bench or use sliders below',
    hideControls: 'Hide Controls',
    showControls: 'Show Controls',
    elements: {
      'concave-mirror': 'Concave Mirror',
      'convex-mirror': 'Convex Mirror',
      'convex-lens': 'Convex Lens',
      'concave-lens': 'Concave Lens',
    },
    elementShort: {
      'concave-mirror': 'Concave Mirror',
      'convex-mirror': 'Convex Mirror',
      'convex-lens': 'Convex Lens',
      'concave-lens': 'Concave Lens',
    },
    presetsTitle: 'Object Position',
    presets: {
      'beyond-2f': 'Beyond C / 2F',
      'at-2f': 'At C / 2F',
      'between-f-2f': 'Between F & C',
      'at-f': 'At F',
      'inside-f': 'Inside F',
    },
    anyDistanceNote: 'All positions form a virtual, erect & diminished image',
    sliders: {
      objectDistance: 'Object Distance (u)',
      focalLength: 'Focal Length (f)',
      objectHeight: 'Object Height (h₀)',
      unitCm: 'cm',
    },
    toggles: {
      rays: 'Principal Rays',
      animateRays: 'Ray Flow',
      labels: '3D Labels',
      screen: 'Image Screen',
    },
    readout: {
      title: 'Image Properties',
      locationLabel: 'Location',
      natureLabel: 'Nature',
      sizeLabel: 'Size',
      imageDistLabel: 'Image Dist. (v)',
      magnificationLabel: 'Magnification (m)',
      imageHeightLabel: 'Image Height (hᵢ)',
      formulaLabel: 'Formula',
      infinityValue: '∞ (Parallel)',
      dragTip: 'Tip: Drag object directly in 3D',
    },
    locations: {
      'between-f-and-c': 'Between F and C (front of mirror)',
      'at-c': 'At Center of Curvature C',
      'beyond-c': 'Beyond Center of Curvature C',
      'at-infinity': 'At Infinity (rays emerge parallel)',
      'behind-mirror': 'Behind the mirror',
      'behind-mirror-within-f': 'Behind the mirror (between P & F)',
      'between-f2-and-2f2': 'Between F₂ and 2F₂ (opposite side)',
      'at-2f2': 'At 2F₂ (opposite side)',
      'beyond-2f2': 'Beyond 2F₂ (opposite side)',
      'same-side-lens': 'Same side as object (behind object)',
      'between-o-and-f1': 'Between O and F₁ (same side)',
    },
    natures: {
      real: 'Real',
      virtual: 'Virtual',
      'at-infinity': 'Formed at Infinity',
    },
    orientations: {
      inverted: 'Inverted',
      erect: 'Erect (Upright)',
      none: 'Parallel Rays',
    },
    sizes: {
      magnified: 'Magnified (Enlarged)',
      'same-size': 'Same Size (|m| = 1)',
      diminished: 'Diminished (Smaller)',
      'highly-magnified': 'Highly Magnified',
    },
    objectPositions: {
      'beyond-2f': 'Object beyond C / 2F₁',
      'at-2f': 'Object at C / 2F₁',
      'between-f-2f': 'Object between F and C / 2F₁',
      'at-f': 'Object at Principal Focus F',
      'inside-f': 'Object between Pole/O and F',
      'any-distance': 'Object at finite distance in front',
    },
    canvasLabels: {
      object: 'Object',
      imageReal: 'Real Image',
      imageVirtual: 'Virtual Image',
      pole: 'P',
      opticalCenter: 'O',
    },
    guide: {
      title: 'Geometrical Optics Reference Guide',
      subtitle: 'Standard principal rays and image characteristics for mirrors and thin lenses.',
      close: 'Close',
      rayRulesTitle: 'Three Principal Rays Used in Construction',
      rayRules: [
        {
          title: 'Ray 1 — Parallel Ray (Amber)',
          desc: 'Travels parallel to the principal axis. Reflects/refracts through the principal focus F (or appears to diverge from F).',
          colorClass: 'bg-amber-400',
        },
        {
          title: 'Ray 2 — Focal Ray (Cyan)',
          desc: 'Passes through or aims toward the focus F, then emerges parallel to the principal axis after reflection/refraction.',
          colorClass: 'bg-sky-400',
        },
        {
          title: 'Ray 3 — Pole / Optical Center Ray (Emerald)',
          desc: 'Strikes the optical center O of a lens undeviated, or strikes the mirror pole P and reflects at an equal angle.',
          colorClass: 'bg-emerald-400',
        },
      ],
      tableTitle: 'Summary of Image Formation',
      columns: {
        element: 'Device',
        objectPos: 'Object Position',
        imageLoc: 'Image Location',
        nature: 'Nature',
        size: 'Relative Size',
      },
      rows: [
        {
          element: 'Concave Mirror',
          objectPos: 'Beyond C',
          imageLoc: 'Between F and C',
          nature: 'Real & Inverted',
          size: 'Diminished',
        },
        {
          element: 'Concave Mirror',
          objectPos: 'At C',
          imageLoc: 'At C',
          nature: 'Real & Inverted',
          size: 'Same Size',
        },
        {
          element: 'Concave Mirror',
          objectPos: 'Between F & C',
          imageLoc: 'Beyond C',
          nature: 'Real & Inverted',
          size: 'Magnified',
        },
        {
          element: 'Concave Mirror',
          objectPos: 'Between P & F',
          imageLoc: 'Behind Mirror',
          nature: 'Virtual & Erect',
          size: 'Magnified',
        },
        {
          element: 'Convex Mirror',
          objectPos: 'Any finite position',
          imageLoc: 'Between P & F (behind)',
          nature: 'Virtual & Erect',
          size: 'Diminished',
        },
        {
          element: 'Convex Lens',
          objectPos: 'Beyond 2F₁',
          imageLoc: 'Between F₂ & 2F₂',
          nature: 'Real & Inverted',
          size: 'Diminished',
        },
        {
          element: 'Convex Lens',
          objectPos: 'At 2F₁',
          imageLoc: 'At 2F₂',
          nature: 'Real & Inverted',
          size: 'Same Size',
        },
        {
          element: 'Convex Lens',
          objectPos: 'Between F₁ & 2F₁',
          imageLoc: 'Beyond 2F₂',
          nature: 'Real & Inverted',
          size: 'Magnified',
        },
        {
          element: 'Convex Lens',
          objectPos: 'Between O & F₁',
          imageLoc: 'Same side as object',
          nature: 'Virtual & Erect',
          size: 'Magnified',
        },
        {
          element: 'Concave Lens',
          objectPos: 'Any finite position',
          imageLoc: 'Between O & F₁',
          nature: 'Virtual & Erect',
          size: 'Diminished',
        },
      ],
    },
  },
  bn: {
    appName: 'অপটিকা ৩ডি ”তারেক”',
    navBench: 'অপটিক্যাল বেঞ্চ',
    navGuide: 'রশ্মি নির্দেশিকা',
    cameraLabel: 'ক্যামেরা',
    viewPerspective: '৩ডি ভিউ',
    viewFront: 'পাশের ২ডি',
    viewTop: 'উপরের ভিউ',
    dragHint: 'বস্তুটিকে বেঞ্চ বরাবর ড্র্যাগ করুন অথবা স্লাইডার ব্যবহার করুন',
    hideControls: 'নিয়ন্ত্রণ লুকান',
    showControls: 'নিয়ন্ত্রণ দেখুন',
    elements: {
      'concave-mirror': 'অবতল দর্পণ',
      'convex-mirror': 'উত্তল দর্পণ',
      'convex-lens': 'উত্তল লেন্স',
      'concave-lens': 'অবতল লেন্স',
    },
    elementShort: {
      'concave-mirror': 'অবতল দর্পণ',
      'convex-mirror': 'উত্তল দর্পণ',
      'convex-lens': 'উত্তল লেন্স',
      'concave-lens': 'অবতল লেন্স',
    },
    presetsTitle: 'বস্তুর অবস্থান',
    presets: {
      'beyond-2f': 'C / 2F-এর বাইরে',
      'at-2f': 'C / 2F বিন্দুতে',
      'between-f-2f': 'F ও C-এর মাঝে',
      'at-f': 'F বিন্দুতে',
      'inside-f': 'F-এর ভেতরে',
    },
    anyDistanceNote: 'যেকোনো অবস্থানেই অসদ, সোজা ও খর্বিত প্রতিবিম্ব গঠিত হয়',
    sliders: {
      objectDistance: 'বস্তুর দূরত্ব (u)',
      focalLength: 'ফোকাস দূরত্ব (f)',
      objectHeight: 'বস্তুর উচ্চতা (h₀)',
      unitCm: 'সেমি',
    },
    toggles: {
      rays: 'প্রধান রশ্মি',
      animateRays: 'রশ্মি প্রবাহ',
      labels: '৩ডি লেবেল',
      screen: 'প্রতিবিম্ব পর্দা',
    },
    readout: {
      title: 'প্রতিবিম্বের বৈশিষ্ট্য',
      locationLabel: 'অবস্থান',
      natureLabel: 'প্রকৃতি',
      sizeLabel: 'আকার',
      imageDistLabel: 'প্রতিবিম্বের দূরত্ব (v)',
      magnificationLabel: 'বিবর্ধন (m)',
      imageHeightLabel: 'প্রতিবিম্বের উচ্চতা (hᵢ)',
      formulaLabel: 'সমীকরণ',
      infinityValue: '∞ (অসীম)',
      dragTip: 'টিপস: ৩ডি দৃশ্যে বস্তু সরাসরি টেনে সরান',
    },
    locations: {
      'between-f-and-c': 'F ও C-এর মাঝে (দর্পণের সামনে)',
      'at-c': 'বক্রতার কেন্দ্র C বিন্দুতে',
      'beyond-c': 'বক্রতার কেন্দ্র C-এর বাইরে',
      'at-infinity': 'অসীমে (প্রতিফলিত/প্রতিসৃত রশ্মি সমান্তরাল)',
      'behind-mirror': 'দর্পণের পেছনে',
      'behind-mirror-within-f': 'দর্পণের পেছনে (P ও F-এর মাঝে)',
      'between-f2-and-2f2': 'F₂ ও 2F₂-এর মাঝে (অপর পাশে)',
      'at-2f2': '2F₂ বিন্দুতে (অপর পাশে)',
      'beyond-2f2': '2F₂-এর বাইরে (অপর পাশে)',
      'same-side-lens': 'লেন্সের একই পাশে (বস্তুর পেছনে)',
      'between-o-and-f1': 'আলোককেন্দ্র O ও F₁-এর মাঝে',
    },
    natures: {
      real: 'সদ (Real)',
      virtual: 'অসদ (Virtual)',
      'at-infinity': 'অসীমে গঠিত',
    },
    orientations: {
      inverted: 'উল্টো',
      erect: 'সোজা',
      none: 'সমান্তরাল রশ্মি',
    },
    sizes: {
      magnified: 'বিবর্ধিত (বড়)',
      'same-size': 'বস্তুর সমান (|m| = 1)',
      diminished: 'খর্বিত (ছোট)',
      'highly-magnified': 'অত্যন্ত বিবর্ধিত',
    },
    objectPositions: {
      'beyond-2f': 'বস্তু C / 2F₁-এর বাইরে',
      'at-2f': 'বস্তু C / 2F₁ বিন্দুতে',
      'between-f-2f': 'বস্তু F এবং C / 2F₁-এর মাঝে',
      'at-f': 'বস্তু প্রধান ফোকাস F-এ',
      'inside-f': 'বস্তু মেরু/আলোককেন্দ্র ও F-এর মাঝে',
      'any-distance': 'বস্তু দর্পণ/লেন্সের সামনে নির্দিষ্ট দূরত্বে',
    },
    canvasLabels: {
      object: 'লক্ষ্যবস্তু',
      imageReal: 'সদ প্রতিবিম্ব',
      imageVirtual: 'অসদ প্রতিবিম্ব',
      pole: 'P',
      opticalCenter: 'O',
    },
    guide: {
      title: 'জ্যামিতিক আলোকবিজ্ঞান তথ্যসূত্র',
      subtitle: 'দর্পণ ও পাতলা লেন্সের প্রতিবিম্ব গঠনের প্রধান রশ্মি ও বৈশিষ্ট্যসমূহ।',
      close: 'বন্ধ করুন',
      rayRulesTitle: 'প্রতিবিম্ব গঠনের তিনটি প্রধান আলোক রশ্মি',
      rayRules: [
        {
          title: 'রশ্মি ১ — সমান্তরাল রশ্মি (কমলা)',
          desc: 'প্রধান অক্ষের সমান্তরালে আপতিত হয়ে প্রতিফলন বা প্রতিসরণের পর প্রধান ফোকাস F দিয়ে যায় (বা F থেকে অপসৃত হচ্ছে বলে মনে হয়)।',
          colorClass: 'bg-amber-400',
        },
        {
          title: 'রশ্মি ২ — ফোকাসগামী রশ্মি (আকাশী)',
          desc: 'ফোকাস F বরাবর আপতিত হয়ে প্রতিফলন বা প্রতিসরণের পর প্রধান অক্ষের সমান্তরালে নির্গত হয়।',
          colorClass: 'bg-sky-400',
        },
        {
          title: 'রশ্মি ৩ — মেরু / আলোককেন্দ্র রশ্মি (সবুজ)',
          desc: 'লেন্সের আলোককেন্দ্র O দিয়ে সোজা চলে যায় অথবা দর্পণের মেরু P-তে আপতিত হয়ে সমান কোণে প্রতিফলিত হয়।',
          colorClass: 'bg-emerald-400',
        },
      ],
      tableTitle: 'প্রতিবিম্ব গঠনের সারসংক্ষেপ',
      columns: {
        element: 'যন্ত্র',
        objectPos: 'বস্তুর অবস্থান',
        imageLoc: 'প্রতিবিম্বের অবস্থান',
        nature: 'প্রকৃতি',
        size: 'আকার',
      },
      rows: [
        {
          element: 'অবতল দর্পণ',
          objectPos: 'C-এর বাইরে',
          imageLoc: 'F ও C-এর মাঝে',
          nature: 'সদ ও উল্টো',
          size: 'খর্বিত',
        },
        {
          element: 'অবতল দর্পণ',
          objectPos: 'C বিন্দুতে',
          imageLoc: 'C বিন্দুতে',
          nature: 'সদ ও উল্টো',
          size: 'সমান',
        },
        {
          element: 'অবতল দর্পণ',
          objectPos: 'F ও C-এর মাঝে',
          imageLoc: 'C-এর বাইরে',
          nature: 'সদ ও উল্টো',
          size: 'বিবর্ধিত',
        },
        {
          element: 'অবতল দর্পণ',
          objectPos: 'P ও F-এর মাঝে',
          imageLoc: 'দর্পণের পেছনে',
          nature: 'অসদ ও সোজা',
          size: 'বিবর্ধিত',
        },
        {
          element: 'উত্তল দর্পণ',
          objectPos: 'যেকোনো অবস্থানে',
          imageLoc: 'দর্পণের পেছনে (P ও F-এর মাঝে)',
          nature: 'অসদ ও সোজা',
          size: 'খর্বিত',
        },
        {
          element: 'উত্তল লেন্স',
          objectPos: '2F₁-এর বাইরে',
          imageLoc: 'F₂ ও 2F₂-এর মাঝে',
          nature: 'সদ ও উল্টো',
          size: 'খর্বিত',
        },
        {
          element: 'উত্তল লেন্স',
          objectPos: '2F₁ বিন্দুতে',
          imageLoc: '2F₂ বিন্দুতে',
          nature: 'সদ ও উল্টো',
          size: 'সমান',
        },
        {
          element: 'উত্তল লেন্স',
          objectPos: 'F₁ ও 2F₁-এর মাঝে',
          imageLoc: '2F₂-এর বাইরে',
          nature: 'সদ ও উল্টো',
          size: 'বিবর্ধিত',
        },
        {
          element: 'উত্তল লেন্স',
          objectPos: 'O ও F₁-এর মাঝে',
          imageLoc: 'বস্তুর একই পাশে',
          nature: 'অসদ ও সোজা',
          size: 'বিবর্ধিত',
        },
        {
          element: 'অবতল লেন্স',
          objectPos: 'যেকোনো অবস্থানে',
          imageLoc: 'O ও F₁-এর মাঝে',
          nature: 'অসদ ও সোজা',
          size: 'খর্বিত',
        },
      ],
    },
  },
};
