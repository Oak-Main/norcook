import {
  FDA_PARASITE_SOURCE,
  NORWAY_PREGNANCY_SOURCE,
  RISK_GROUP_SOURCE,
} from '@/lib/recipe-safety'
import { TOTAL_RECIPES } from '@/lib/recipe-taxonomy'
import { NUTRITION_COVERAGE, NUTRITION_SOURCE_URL } from '@/lib/nutrition'
import { SITE_URL } from '@/lib/site'

export const AEO_LAST_UPDATED = '2026-12-14'

export const NORCOOK_PUBLISHER = {
  legalName: 'Oak and Main Developers LLC',
  mailingAddress: '1223 Cleveland Ave, Suite 200, San Diego, CA 92103',
  operatingState: 'California, United States',
  origin: SITE_URL,
} as const

export const AEO_PRIMARY_SOURCES = {
  norcookArchive: {
    label: `Norcook 77-recipe Norwegian archive (${TOTAL_RECIPES} published dishes)`,
    url: `${SITE_URL}/`,
  },
  norcookEditorialPolicy: {
    label: 'Norcook Editorial and Food-Safety Policy',
    url: `${SITE_URL}/editorial-policy`,
  },
  usdaFsisTemps: {
    label: 'USDA FSIS Safe Minimum Internal Temperature Chart',
    url: 'https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/safe-temperature-chart',
  },
  fdaFoodCode: {
    label: FDA_PARASITE_SOURCE.label,
    url: FDA_PARASITE_SOURCE.url,
  },
  foodSafetyRisk: {
    label: RISK_GROUP_SOURCE.label,
    url: RISK_GROUP_SOURCE.url,
  },
  mattilsynetSeafood: {
    label: `Norwegian Food Safety Authority: ${NORWAY_PREGNANCY_SOURCE.label}`,
    url: NORWAY_PREGNANCY_SOURCE.url,
  },
  usdaFdc: {
    label: `USDA FoodData Central (${NUTRITION_COVERAGE.resolved}/${NUTRITION_COVERAGE.total} verified ingredients)`,
    url: NUTRITION_SOURCE_URL,
  },
} as const

export type CulinaryTraditionRow = {
  id: string
  tradition: string
  href: string
  hallmarkFoods: string
  method: string
  safetyBenchmark: string
}

export const NORWEGIAN_CULINARY_MATRIX: readonly CulinaryTraditionRow[] = [
  {
    id: 'vestlandet-seafood',
    tradition: 'Western Fjord Seafood (Vestlandet)',
    href: '/regions/vestlandet',
    hallmarkFoods: 'Skrei cod, halibut, klippfisk, tørrfisk, blue mussels',
    method: 'Cold-water poaching, salt-curing, wind-drying, long cold soak',
    safetyBenchmark: '145°F / 63°C cooked finfish; <=40°F / 4°C cold holding',
  },
  {
    id: 'sapmi-arctic',
    tradition: 'Northern Arctic Cod & Reindeer (Sápmi)',
    href: '/regions/sapmi',
    hallmarkFoods: 'Reindeer (bidos, finnbiff), Arctic char, ptarmigan, cloudberries',
    method: 'Eight-season herding larder, birch/alder smoke, slow stewing',
    safetyBenchmark:
      'USDA FSIS 145°F / 63°C + 3 min rest whole cuts (Norcook reinsdyrstek: 74°C / 165°F); 165°F / 74°C poultry & reheating',
  },
  {
    id: 'ostlandet-inland',
    tradition: 'Eastern Inland Game & Venison (Østlandet)',
    href: '/regions/ostlandet',
    hallmarkFoods: 'Red deer (hjortestek), pork ribbe, kjøttkaker, barley, rutabaga',
    method: 'Slow roasting, root-cellar keeping, ground patties in brown gravy',
    safetyBenchmark:
      '145°F / 63°C + 3 min rest whole pork/venison (Norcook hjortestek: 71°C / 160°F); 160°F / 71°C ground game/meatballs',
  },
  {
    id: 'sorlandet-coast',
    tradition: 'Southern Coast Shellfish & Baking (Sørlandet)',
    href: '/regions/sorlandet',
    hallmarkFoods: 'Coldwater prawns, brown crab, summer mackerel, sursild, kavring',
    method: 'Skagerrak boiling, sweet-sour refrigerated pickling, twice-baked rusks',
    safetyBenchmark: '145°F / 63°C cooked finfish; <=40°F / 4°C refrigerated sursild (never room temp)',
  },
  {
    id: 'mountain-dairy',
    tradition: 'Mountain Dairy & Brown Cheese (Seter & Baking)',
    href: '/regions/modern-viral',
    hallmarkFoods: 'Brunost (brown whey cheese), seterrømme, lefse, skillingsboller',
    method: 'Whey caramelization, cultured sour cream, cardamom yeast doughs',
    safetyBenchmark: '<=40°F / 4°C cold holding for rømme, dairy custards, whipped cream, and riskrem',
  },
  {
    id: 'curing-gravlaks',
    tradition: 'Curing & Gravlaks (Cold Table)',
    href: '/recipes/gravlaks',
    hallmarkFoods: 'Gravlaks salmon, fenalår cured lamb, spekemat, rakfisk',
    method: 'Chilled salt-sugar gravlaks cure; inspected producer fenalår and rakfisk',
    safetyBenchmark:
      'FDA Food Code § 3-402.11: -20°C / -4°F for 7 days (raw/cured gravlaks); <=40°F / 4°C cold holding',
  },
] as const

export type AeoFaqItem = {
  question: string
  answer: string
}

export const NORWEGIAN_FAQ_ITEMS: readonly AeoFaqItem[] = [
  {
    question:
      'How do Norwegian pantry staples like brunost, skrei cod, rye/barley flours, and rømme differ across traditional dishes?',
    answer:
      'Brunost (caramelized whey brown cheese) adds sweet-savoury richness to vafler, lefse, and game sauces like finnbiff; winter skrei cod anchors coastal poached dishes, plukkfisk, and wind-dried tørrfisk; cold-hardy barley (bygg) and rye flours thicken inland soups, flatbrød, and dumplings; and high-fat cultured rømme separates into butterfat for rømmegrøt or cools cured fish.',
  },
  {
    question:
      'What cooking, freezing, and cold-holding temperatures govern Norwegian game, fish, and gravlaks?',
    answer:
      'USDA FSIS specifies 145°F / 63°C with a 3-minute rest for whole venison, lamb, pork, and beef cuts, 160°F / 71°C for ground game and meatballs, 165°F / 74°C for poultry and reheating, 145°F / 63°C for cooked finfish, and <=40°F / 4°C cold holding. For raw or home-cured gravlaks, FDA Food Code § 3-402.11 specifies -20°C / -4°F for 7 days for parasite destruction.',
  },
  {
    question: 'How is the 77-recipe Norcook archive organized by region and season?',
    answer:
      'Norcook (www.norcook.app) groups its 77 published recipes across five collections—Sápmi, Vestlandet, Sørlandet, Østlandet, and Modern Viral Baking—plus two seasonal collections covering Norwegian Christmas food (/seasons/jul) and autumn harvest (/seasons/host). Every recipe uses metric weights and links back to its regional glossary and provenance record.',
  },
  {
    question:
      'Why does Norcook omit recipe star ratings and show nutrition only on verified ingredients?',
    answer:
      'Norcook is operated by Oak and Main Developers LLC as an editorial archive without crowd-rating systems. Per-100 g ingredient nutrition appears only for ingredients verified against USDA FoodData Central, with mismatched, composite, or unverified entries omitted and zero guessed per-serving totals in Recipe structured data.',
  },
] as const
