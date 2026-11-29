export type OpticalElementType =
  | 'concave-mirror'
  | 'convex-mirror'
  | 'convex-lens'
  | 'concave-lens';

export type PositionCaseId =
  | 'beyond-2f'
  | 'at-2f'
  | 'between-f-2f'
  | 'at-f'
  | 'inside-f'
  | 'any-distance';

export type ImageNatureType = 'real' | 'virtual' | 'at-infinity';
export type ImageOrientation = 'inverted' | 'erect' | 'none';
export type ImageSizeCategory = 'magnified' | 'same-size' | 'diminished' | 'highly-magnified';

export interface OpticsParams {
  elementType: OpticalElementType;
  /** Positive distance of object from optical center/pole in cm (object sits at x = -objectDistance) */
  objectDistance: number;
  /** Magnitude of focal length in cm (> 0) */
  focalLength: number;
  /** Object height in cm (> 0) */
  objectHeight: number;
}

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface RayTrace {
  id: 'parallel' | 'focal' | 'center';
  /** Solid incoming ray from object tip to optical element */
  incident: [Vec3Tuple, Vec3Tuple];
  /** Solid outgoing ray (reflected or refracted) */
  outgoing: [Vec3Tuple, Vec3Tuple];
  /** Optional dashed virtual extension behind mirror or backwards from refracted ray */
  virtualExtension: [Vec3Tuple, Vec3Tuple] | null;
}

export interface OpticsResult {
  isMirror: boolean;
  isConverging: boolean;
  /** Signed Cartesian focal length f (cm) where light travels left -> right (+x) */
  signedFocalLength: number;
  /** Signed Cartesian object position u = -objectDistance (cm) */
  signedU: number;
  /** Signed Cartesian image position v (cm), or null when at infinity */
  signedV: number | null;
  /** Absolute image distance |v| (cm), or null when at infinity */
  imageDistanceMag: number | null;
  /** Magnification m = h_i / h_o, or null when at infinity */
  magnification: number | null;
  /** Signed image height h_i (cm), negative = inverted, or null when at infinity */
  imageHeight: number | null;
  isAtInfinity: boolean;
  nature: ImageNatureType;
  orientation: ImageOrientation;
  sizeCategory: ImageSizeCategory;
  caseId: PositionCaseId;
  /** Location key for UI descriptions */
  locationKey:
    | 'between-f-and-c'
    | 'at-c'
    | 'beyond-c'
    | 'at-infinity'
    | 'behind-mirror'
    | 'behind-mirror-within-f'
    | 'between-f2-and-2f2'
    | 'at-2f2'
    | 'beyond-2f2'
    | 'same-side-lens'
    | 'between-o-and-f1';
  /** Focal point positions along x-axis (cm) */
  primaryFocusX: number;
  secondaryFocusX: number | null;
  centerOfCurvatureX: number;
  /** 3D/2D ray segments in cm coordinates (y = height above principal axis, z = 0) */
  rays: RayTrace[];
}

export const CM_TO_SCENE = 0.1; // 10 cm = 1.0 Three.js unit
export const BENCH_HALF_LENGTH_CM = 85;
export const APERTURE_HALF_HEIGHT_CM = 18;

const INFINITY_EPSILON = 0.35; // cm tolerance around focal point
const EXACT_MATCH_EPSILON = 0.6; // cm tolerance for 2F / C classification

export function isMirrorElement(type: OpticalElementType): boolean {
  return type === 'concave-mirror' || type === 'convex-mirror';
}

export function isConvergingElement(type: OpticalElementType): boolean {
  return type === 'concave-mirror' || type === 'convex-lens';
}

/**
 * Returns preset object distance (in cm) for standard textbook cases.
 */
export function getPresetDistance(
  preset: Exclude<PositionCaseId, 'any-distance'>,
  focalLength: number
): number {
  switch (preset) {
    case 'beyond-2f':
      return Math.min(80, Math.round(focalLength * 2.8));
    case 'at-2f':
      return Math.round(focalLength * 2);
    case 'between-f-2f':
      return Math.round(focalLength * 1.45);
    case 'at-f':
      return Math.round(focalLength);
    case 'inside-f':
      return Math.max(4, Math.round(focalLength * 0.55));
  }
}

/**
 * Computes exact paraxial image location, nature, magnification, and principal ray geometry.
 * Coordinate system (cm):
 * - Principal axis is along X, Optical Center / Pole is at x = 0.
 * - Incident light travels from Left (-X) toward Right (+X).
 * - Object is always located at x_o = -objectDistance (< 0) with tip at (x_o, objectHeight).
 */
export function calculateOptics(params: OpticsParams): OpticsResult {
  const { elementType, objectDistance, focalLength, objectHeight } = params;
  const d_o = Math.max(2, objectDistance);
  const f = Math.max(5, focalLength);
  const h_o = Math.max(1, objectHeight);
  const u = -d_o;

  const isMirror = isMirrorElement(elementType);
  const isConverging = isConvergingElement(elementType);

  let signedFocalLength = f;
  if (elementType === 'concave-mirror' || elementType === 'concave-lens') {
    signedFocalLength = -f;
  } else {
    signedFocalLength = f;
  }

  let signedV: number | null = null;
  let magnification: number | null = null;
  let isAtInfinity = false;

  if (isMirror) {
    // Mirror equation: 1/v + 1/u = 1/f_signed => 1/v = 1/f_signed - 1/u
    if (elementType === 'concave-mirror' && Math.abs(d_o - f) < INFINITY_EPSILON) {
      isAtInfinity = true;
    } else {
      const invV = 1 / signedFocalLength - 1 / u;
      signedV = 1 / invV;
      magnification = -signedV / u;
    }
  } else {
    // Thin lens equation: 1/v - 1/u = 1/f_signed => 1/v = 1/f_signed + 1/u
    if (elementType === 'convex-lens' && Math.abs(d_o - f) < INFINITY_EPSILON) {
      isAtInfinity = true;
    } else {
      const invV = 1 / signedFocalLength + 1 / u;
      signedV = 1 / invV;
      magnification = signedV / u;
    }
  }

  const imageDistanceMag = signedV !== null ? Math.abs(signedV) : null;
  const imageHeight = magnification !== null ? magnification * h_o : null;

  // Determine nature & orientation
  let nature: ImageNatureType = 'at-infinity';
  let orientation: ImageOrientation = 'none';

  if (!isAtInfinity && signedV !== null && magnification !== null) {
    if (isMirror) {
      // For mirrors, real images form in front of the mirror (x < 0)
      nature = signedV < 0 ? 'real' : 'virtual';
    } else {
      // For lenses, real images form on the opposite side (x > 0)
      nature = signedV > 0 ? 'real' : 'virtual';
    }
    orientation = magnification < 0 ? 'inverted' : 'erect';
  }

  // Size classification
  let sizeCategory: ImageSizeCategory = 'same-size';
  if (isAtInfinity || magnification === null) {
    sizeCategory = 'highly-magnified';
  } else {
    const absM = Math.abs(magnification);
    if (Math.abs(absM - 1) < 0.04) {
      sizeCategory = 'same-size';
    } else if (absM > 1) {
      sizeCategory = 'magnified';
    } else {
      sizeCategory = 'diminished';
    }
  }

  // Classify position case & location key
  let caseId: PositionCaseId = 'any-distance';
  let locationKey: OpticsResult['locationKey'] = 'beyond-c';

  if (!isConverging) {
    caseId = 'any-distance';
    locationKey = isMirror ? 'behind-mirror-within-f' : 'between-o-and-f1';
  } else {
    if (Math.abs(d_o - f) < INFINITY_EPSILON) {
      caseId = 'at-f';
      locationKey = 'at-infinity';
    } else if (d_o < f) {
      caseId = 'inside-f';
      locationKey = isMirror ? 'behind-mirror' : 'same-side-lens';
    } else if (Math.abs(d_o - 2 * f) <= EXACT_MATCH_EPSILON) {
      caseId = 'at-2f';
      locationKey = isMirror ? 'at-c' : 'at-2f2';
    } else if (d_o > 2 * f) {
      caseId = 'beyond-2f';
      locationKey = isMirror ? 'between-f-and-c' : 'between-f2-and-2f2';
    } else {
      caseId = 'between-f-2f';
      locationKey = isMirror ? 'beyond-c' : 'beyond-2f2';
    }
  }

  // Focal & curvature marker positions (in cm)
  const primaryFocusX = isMirror ? signedFocalLength : -f;
  const secondaryFocusX = isMirror ? null : f;
  const centerOfCurvatureX = isMirror ? signedFocalLength * 2 : -2 * f;

  // Build principal ray geometry (all coordinates in cm)
  const rays = computePrincipalRays({
    elementType,
    u,
    h_o,
    f,
    signedFocalLength,
    signedV,
    imageHeight,
    isAtInfinity,
  });

  return {
    isMirror,
    isConverging,
    signedFocalLength,
    signedU: u,
    signedV,
    imageDistanceMag,
    magnification,
    imageHeight,
    isAtInfinity,
    nature,
    orientation,
    sizeCategory,
    caseId,
    locationKey,
    primaryFocusX,
    secondaryFocusX,
    centerOfCurvatureX,
    rays,
  };
}

function pt(x: number, y: number): Vec3Tuple {
  return { x, y, z: 0 };
}

function extendRayDirection(
  startX: number,
  startY: number,
  dirX: number,
  dirY: number,
  maxDist: number
): Vec3Tuple {
  const len = Math.hypot(dirX, dirY) || 1;
  const nx = dirX / len;
  const ny = dirY / len;
  return pt(startX + nx * maxDist, startY + ny * maxDist);
}

interface RayBuildInput {
  elementType: OpticalElementType;
  u: number;
  h_o: number;
  f: number;
  signedFocalLength: number;
  signedV: number | null;
  imageHeight: number | null;
  isAtInfinity: boolean;
}

function computePrincipalRays(input: RayBuildInput): RayTrace[] {
  const { elementType, u, h_o, f, signedV, imageHeight, isAtInfinity } = input;
  const isMirror = isMirrorElement(elementType);
  const tipX = u; // negative
  const tipY = h_o;

  const RAY_EXTENT = 92; // cm outgoing extent when diverging or at infinity
  const BACKWARD_EXTENT = 75;

  // Helper to get finite image endpoint or extended direction
  const hasFiniteRealImage =
    !isAtInfinity &&
    signedV !== null &&
    imageHeight !== null &&
    ((isMirror && signedV < 0) || (!isMirror && signedV > 0));

  const hasVirtualImage =
    !isAtInfinity &&
    signedV !== null &&
    imageHeight !== null &&
    ((isMirror && signedV > 0) || (!isMirror && signedV < 0));

  // Clamp visual endpoint distance so extreme magnifications remain clean on the bench
  const clampedImgX =
    signedV !== null
      ? Math.max(-BENCH_HALF_LENGTH_CM - 15, Math.min(BENCH_HALF_LENGTH_CM + 15, signedV))
      : 0;
  const clampedImgY =
    signedV !== null && imageHeight !== null && signedV !== 0
      ? imageHeight * (clampedImgX / signedV)
      : imageHeight ?? 0;

  // --- RAY 1: Parallel to Principal Axis -> Focus ---
  const r1HitX = 0;
  const r1HitY = tipY;
  let r1Outgoing: [Vec3Tuple, Vec3Tuple];
  let r1Virtual: [Vec3Tuple, Vec3Tuple] | null = null;

  if (elementType === 'concave-mirror') {
    // Reflects toward/through F(-f, 0)
    const dx = -f - r1HitX;
    const dy = 0 - r1HitY;
    if (hasFiniteRealImage && signedV !== null && Math.abs(signedV) <= 95) {
      // Extend past image point slightly for visual clarity
      r1Outgoing = [
        pt(r1HitX, r1HitY),
        extendRayDirection(r1HitX, r1HitY, dx, dy, Math.max(Math.hypot(signedV - r1HitX, (imageHeight ?? 0) - r1HitY) + 12, 45)),
      ];
    } else {
      r1Outgoing = [pt(r1HitX, r1HitY), extendRayDirection(r1HitX, r1HitY, dx, dy, RAY_EXTENT)];
    }
    if (hasVirtualImage && signedV !== null && imageHeight !== null) {
      r1Virtual = [pt(r1HitX, r1HitY), pt(clampedImgX, clampedImgY)];
    }
  } else if (elementType === 'convex-mirror') {
    // Reflects away from virtual focus F(+f, 0)
    const dx = r1HitX - f; // negative (-f) -> goes left
    const dy = r1HitY - 0; // positive -> goes up-left
    r1Outgoing = [pt(r1HitX, r1HitY), extendRayDirection(r1HitX, r1HitY, dx, dy, RAY_EXTENT)];
    r1Virtual = [pt(r1HitX, r1HitY), pt(f, 0)];
  } else if (elementType === 'convex-lens') {
    // Refracts through secondary focus F2(+f, 0)
    const dx = f - r1HitX; // +f
    const dy = 0 - r1HitY; // -h_o
    if (hasFiniteRealImage && signedV !== null && Math.abs(signedV) <= 95) {
      r1Outgoing = [
        pt(r1HitX, r1HitY),
        extendRayDirection(r1HitX, r1HitY, dx, dy, Math.max(Math.hypot(signedV - r1HitX, (imageHeight ?? 0) - r1HitY) + 12, 45)),
      ];
    } else {
      r1Outgoing = [pt(r1HitX, r1HitY), extendRayDirection(r1HitX, r1HitY, dx, dy, RAY_EXTENT)];
    }
    if (hasVirtualImage && signedV !== null && imageHeight !== null) {
      r1Virtual = [pt(r1HitX, r1HitY), pt(clampedImgX, clampedImgY)];
    }
  } else {
    // Concave lens: refracts away from primary focus F1(-f, 0)
    const dx = r1HitX - -f; // +f -> goes right
    const dy = r1HitY - 0; // +h_o -> goes up-right
    r1Outgoing = [pt(r1HitX, r1HitY), extendRayDirection(r1HitX, r1HitY, dx, dy, RAY_EXTENT)];
    r1Virtual = [pt(r1HitX, r1HitY), pt(-f, 0)];
  }

  // --- RAY 2: Through/Toward Focus -> Parallel ---
  let r2HitY: number;
  let r2Outgoing: [Vec3Tuple, Vec3Tuple];
  let r2Virtual: [Vec3Tuple, Vec3Tuple] | null = null;

  if (elementType === 'concave-mirror') {
    // Line from tip(u, h_o) through F(-f, 0) hits mirror plane x=0 at y_hit
    if (Math.abs(u - -f) < INFINITY_EPSILON) {
      // At F: instead of focal ray, trace Center-of-Curvature ray through C(-2f, 0)
      const slopeC = (tipY - 0) / (tipX - -2 * f);
      r2HitY = tipY + slopeC * (0 - tipX);
      const dx = tipX - -2 * f;
      const dy = tipY - 0;
      r2Outgoing = [pt(0, r2HitY), extendRayDirection(0, r2HitY, -dx, -dy, RAY_EXTENT)];
    } else {
      const slope = (0 - tipY) / (-f - tipX);
      r2HitY = tipY + slope * (0 - tipX);
      r2Outgoing = [pt(0, r2HitY), pt(-RAY_EXTENT, r2HitY)];
      if (hasVirtualImage && signedV !== null && imageHeight !== null) {
        r2Virtual = [pt(0, r2HitY), pt(clampedImgX, r2HitY)];
      }
    }
  } else if (elementType === 'convex-mirror') {
    // Aimed toward F(+f, 0): hits mirror at y_hit, reflects parallel to axis (-X)
    const slope = (0 - tipY) / (f - tipX);
    r2HitY = tipY + slope * (0 - tipX);
    r2Outgoing = [pt(0, r2HitY), pt(-RAY_EXTENT, r2HitY)];
    r2Virtual = [pt(0, r2HitY), pt(Math.max(f, clampedImgX), r2HitY)];
  } else if (elementType === 'convex-lens') {
    if (Math.abs(u - -f) < INFINITY_EPSILON) {
      // At F1: ray aimed upward/downward at aperture edge won't work via F1; trace a symmetric rim ray
      r2HitY = -tipY * 0.65;
      // Thin lens deflection: angle change = -y_hit / f
      const incSlope = (r2HitY - tipY) / (0 - tipX);
      const outSlope = incSlope - r2HitY / f;
      r2Outgoing = [pt(0, r2HitY), extendRayDirection(0, r2HitY, 1, outSlope, RAY_EXTENT)];
    } else {
      const slope = (0 - tipY) / (-f - tipX);
      r2HitY = tipY + slope * (0 - tipX);
      r2Outgoing = [pt(0, r2HitY), pt(RAY_EXTENT, r2HitY)];
      if (hasVirtualImage && signedV !== null && imageHeight !== null) {
        r2Virtual = [pt(0, r2HitY), pt(clampedImgX, r2HitY)];
      }
    }
  } else {
    // Concave lens: aimed toward F2(+f, 0), emerges parallel to axis (+X)
    const slope = (0 - tipY) / (f - tipX);
    r2HitY = tipY + slope * (0 - tipX);
    r2Outgoing = [pt(0, r2HitY), pt(RAY_EXTENT, r2HitY)];
    r2Virtual = [pt(0, r2HitY), pt(-BACKWARD_EXTENT * 0.7, r2HitY)];
  }

  // --- RAY 3: Pole P(0,0) for Mirrors / Optical Center O(0,0) for Lenses ---
  const r3HitX = 0;
  const r3HitY = 0;
  let r3Outgoing: [Vec3Tuple, Vec3Tuple];
  let r3Virtual: [Vec3Tuple, Vec3Tuple] | null = null;

  if (isMirror) {
    // Hits Pole (0,0) and reflects symmetrically across principal axis:
    // Incoming direction: (-u, -h_o), reflected goes toward (u, -h_o) -> (-X, -Y)
    const dx = tipX; // negative
    const dy = -tipY; // negative
    if (hasFiniteRealImage && signedV !== null && Math.abs(signedV) <= 95) {
      r3Outgoing = [
        pt(r3HitX, r3HitY),
        extendRayDirection(r3HitX, r3HitY, dx, dy, Math.max(Math.hypot(signedV, imageHeight ?? 0) + 12, 45)),
      ];
    } else {
      r3Outgoing = [pt(r3HitX, r3HitY), extendRayDirection(r3HitX, r3HitY, dx, dy, RAY_EXTENT)];
    }
    if (hasVirtualImage && signedV !== null && imageHeight !== null) {
      r3Virtual = [pt(r3HitX, r3HitY), pt(clampedImgX, clampedImgY)];
    }
  } else {
    // Passes undeviated through Optical Center O(0,0)
    const dx = -tipX; // positive (+d_o)
    const dy = -tipY; // negative (-h_o)
    if (hasFiniteRealImage && signedV !== null && Math.abs(signedV) <= 95) {
      r3Outgoing = [
        pt(r3HitX, r3HitY),
        extendRayDirection(r3HitX, r3HitY, dx, dy, Math.max(Math.hypot(signedV, imageHeight ?? 0) + 12, 45)),
      ];
    } else {
      r3Outgoing = [pt(r3HitX, r3HitY), extendRayDirection(r3HitX, r3HitY, dx, dy, RAY_EXTENT)];
    }
    if (hasVirtualImage && signedV !== null && imageHeight !== null) {
      r3Virtual = [pt(r3HitX, r3HitY), pt(clampedImgX, clampedImgY)];
    }
  }

  return [
    {
      id: 'parallel',
      incident: [pt(tipX, tipY), pt(r1HitX, r1HitY)],
      outgoing: r1Outgoing,
      virtualExtension: r1Virtual,
    },
    {
      id: 'focal',
      incident: [pt(tipX, tipY), pt(0, r2HitY)],
      outgoing: r2Outgoing,
      virtualExtension: r2Virtual,
    },
    {
      id: 'center',
      incident: [pt(tipX, tipY), pt(r3HitX, r3HitY)],
      outgoing: r3Outgoing,
      virtualExtension: r3Virtual,
    },
  ];
}
