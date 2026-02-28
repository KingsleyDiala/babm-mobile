/**
 * Vehicle category detection utility
 * Determines vehicle type from vehicle_type field or name-based keyword matching
 */

export type VehicleCategory = "PKW" | "MOTORRAD" | "MOFA" | "LKW" | "BUS" | "TRAKTOR" | "ANHAENGER";

interface VehicleCategoryInput {
  vehicle_type?: string | null;
  name?: string;
  brand?: string;
  model?: string;
}

const VALID_CATEGORIES: VehicleCategory[] = [
  "PKW",
  "MOTORRAD",
  "MOFA",
  "LKW",
  "BUS",
  "TRAKTOR",
  "ANHAENGER",
];

/** Keyword maps for name-based detection (German + common brand terms) */
const KEYWORD_MAP: Array<{ category: VehicleCategory; keywords: string[] }> = [
  {
    category: "MOTORRAD",
    keywords: [
      "motorrad",
      "motorcycle",
      "r 1250",
      "r1250",
      "r 1200",
      "r1200",
      "cbr",
      "gsxr",
      "gsx-r",
      "ninja",
      "scrambler",
      "enduro",
      "adventure",
      "supermoto",
      "chopper",
      "harley",
      "ducati",
      "kawasaki z",
      "yamaha mt",
      "honda cb",
      "leichtmotorrad",
      "schulungsmotorrad",
    ],
  },
  {
    category: "MOFA",
    keywords: [
      "mofa",
      "roller",
      "scooter",
      "moped",
      "vespa",
      "primavera",
      "piaggio",
      "50ccm",
      "125ccm",
    ],
  },
  {
    category: "LKW",
    keywords: [
      "lkw",
      "truck",
      "sattelzug",
      "sattel",
      "lastwagen",
      "lastkraft",
      "man tgx",
      "man tgs",
      "actros",
      "scania",
      "volvo fh",
      "daf xf",
      "iveco",
      "zugmaschine",
      "verteiler-lkw",
      "atego",
    ],
  },
  {
    category: "BUS",
    keywords: [
      "bus",
      "stadtbus",
      "reisebus",
      "citaro",
      "omnibus",
      "linienbus",
      "setra",
      "tourismo",
      "neoplan",
      "kleinbus",
    ],
  },
  {
    category: "TRAKTOR",
    keywords: [
      "traktor",
      "tractor",
      "schlepper",
      "john deere",
      "fendt",
      "deutz",
      "claas",
      "landmaschine",
    ],
  },
  {
    category: "ANHAENGER",
    keywords: ["anhänger", "anhaenger", "trailer", "auflieger", "hänger", "haenger"],
  },
];

/**
 * Determine vehicle category from available data
 * Priority: vehicle_type field > name keyword matching > default (PKW)
 */
export function getVehicleCategory(vehicle: VehicleCategoryInput): VehicleCategory {
  // 1. Check explicit vehicle_type field
  if (vehicle.vehicle_type) {
    const normalized = vehicle.vehicle_type.toUpperCase().trim();
    if (VALID_CATEGORIES.includes(normalized as VehicleCategory)) {
      return normalized as VehicleCategory;
    }
    // Check keyword matches against vehicle_type value
    const lower = vehicle.vehicle_type.toLowerCase().trim();
    for (const entry of KEYWORD_MAP) {
      if (entry.keywords.some((kw) => lower.includes(kw))) {
        return entry.category;
      }
    }
  }

  // 2. Keyword match on combined name/brand/model
  const searchString = [vehicle.name, vehicle.brand, vehicle.model]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (searchString) {
    for (const entry of KEYWORD_MAP) {
      if (entry.keywords.some((keyword) => searchString.includes(keyword))) {
        return entry.category;
      }
    }
  }

  // 3. Default to PKW
  return "PKW";
}
