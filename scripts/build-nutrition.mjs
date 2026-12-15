#!/usr/bin/env node
/**
 * Build the site-shaped ingredient nutrition artifact from the portfolio
 * ingredient dictionary (USDA FoodData Central data, resolved offline).
 *
 * The dictionary is a committed build-time artifact — no runtime API calls.
 * Every resolved entry is audited against composite/fast-food/wrong-ingredient
 * denylists and physical macro/calorie plausibility bounds so no corrupted or
 * fabricated nutrition figure can ever reach a published recipe page.
 *
 * Usage:
 *   node scripts/build-nutrition.mjs
 *   DICTIONARY_PATH=<path-to-updated-bundle> node scripts/build-nutrition.mjs
 *   node scripts/build-nutrition.mjs <path-to-updated-bundle>
 */
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const SITE_ID = 'norcook'

/**
 * Audited set of USDA FDC IDs stripped from Norcook due to fast-food,
 * composite-dish, flavored/sweetened, wrong-ingredient, rounded-to-zero spice,
 * or physically impossible Branded per-100 g labels.
 */
export const BLOCKED_FDC_IDS = new Set([
  // Fast-food, composite dishes, snacks, desserts, and drinks mismatched to raw ingredients
  1960149, // ALDERWOOD SMOKED SEA SALT -> alderwood (smoking wood)
  2707533, // Almond butter -> almond (whole nut)
  1894087, // ARCTIC CHAR PREMIUM SKIN FILLETS, HONEY & CHIPOTLE -> arctic char
  2708361, // Barley (cooked FNDDS with fat & 199 mg Na) -> dry pearl barley
  747997, // Eggs, Grade A, Large, egg white -> beaten egg (whole egg)
  2706521, // Lamb or mutton loaf -> beef or mutton / mutton broth / mutton on the bone
  2321499, // BEETROOT CHIPS -> beetroot
  1772377, // BIRCH BEER -> birch smoke
  2707971, // Marie biscuit -> biscuit base
  2399834, // BLANCHED ALMOND MEAL FLOUR -> blanched almond
  2706173, // Blood sausage -> blood / fresh blood
  2707513, // Peanuts, boiled -> boiled
  2710629, // Cape Cod (vodka cranberry cocktail) -> boiled cod / fresh cod
  171633, // Frankfurter, meat and poultry, cooked, boiled -> boiled salted meat
  171662, // Cereals, oats, instant... -> boiling water
  2058078, // BREAD (146 kcal ultra-low-cal / mis-scaled)
  2290286, // BREADCRUMBS, ORIGINAL (0 kcal / 0 g fat)
  2709484, // Potato, hash brown, from fresh, with cheese -> brown cheese
  2706843, // Crab salad made with imitation crab -> brown crab
  170392, // Cabbage, kimchi -> cabbage
  170500, // Carrot, dehydrated (341 kcal) -> fresh carrot
  2710262, // Sugar substitute and sugar blend -> caster sugar
  2452618, // SUGAR & CINNAMON GROUND (429 kcal vs 85.7 g carbs Atwater violation)
  2622503, // CLEANED OCTOPUS -> cleaned
  2381860, // SALTED BUTTER WITH COARSE SALT -> coarse salt
  2167906, // COCONUT (sweetened 42.9 g sugar, 261 mg Na)
  2099857, // COD (breaded/battered: 5.29 g carbs, 418 mg Na, 12.4 g protein)
  2139069, // COD LIVER (7.3 g dietary fiber in fish liver — corrupted label)
  2027362, // PREPARED SHREDDED SALMON AND COD ROE (25 g fiber/carbs/sugar bogus label)
  2091869, // COFFEE (310 kcal, 23.8 g fat, 19 g sugar creamer/ice cream)
  2474639, // ICE CREAM COGNAC WITH GINGERBREAD -> cognac
  167702, // Oil, flaxseed, cold pressed -> cold milk
  2496401, // FERMENTED CORNFLOUR (cornmeal vs cornstarch/cornflour)
  2708023, // Crisp, apple (baked dessert) -> crisp apple
  2055728, // CRUSTY GARLIC BREAD LOAF -> crusty bread
  2709821, // Cucumber salad made with cucumber and vinegar -> cucumber
  167909, // HORMEL, Cure 81 Ham (US wet-cured deli ham vs dry-cured spekeskinke)
  324653, // Pickles, cucumber, dill or kosher dill -> dill / dill sprigs
  2706914, // Double cheeseburger (McDonalds) -> double cream
  2575290, // EGG (513 kcal, 54.5 g sugar chocolate Easter egg)
  2707334, // Egg white sandwich -> egg white
  2498468, // EGGS (571 kcal, 53.6 g sugar chocolate candy eggs)
  2709907, // Fennel bulb, cooked (fat & 202 mg Na) -> fennel
  2090458, // FISH BALLS (178 kcal fried fish balls vs Norwegian fiskeboller)
  2706449, // Shrimp cocktail -> fjord shrimp
  2120086, // FLATBREAD (soft pita/naan 250 kcal vs crisp Norwegian flatbrød)
  2709457, // Potato, french fries, NS as to fresh or frozen -> fresh or frozen cloudberries
  2651631, // TURKISH ROASTED AND GROUND WITH CARDAMOM COFFEE -> freshly ground cardamom
  175292, // Game meat, antelope, raw -> game stock
  2293484, // CINNAMON, GINGER AND CLOVE HERBAL TEA TONIC -> ginger and cloves
  170580, // Nuts, coconut cream, raw (liquid) -> grated coconut
  2705854, // Beef, ground -> ground / ground almonds
  2030503, // GROUND PORK (652 mg Na seasoned pork sausage)
  172922, // Soup, beef broth or bouillon, powder -> ham broth or water / meat broth or water
  2579937, // NATURAL HOG CASINGS (0 kcal / 100 g protein physically impossible)
  1912464, // ICING (25.7 g fat buttercream vs water glaze)
  2710318, // Italian Ice, no sugar added -> icing sugar
  1957410, // GINGER JUNIPER KOMBUCHA -> juniper
  1851575, // TOMATO CATSUP WITH ROSEMARY AND JUNIPER BERRIES -> juniper berries
  2705775, // Cheese spread, cream cheese -> leipäjuusto cheese
  2038425, // LEMON (300 kcal, 30 g fat, 800 mg Na)
  2025975, // LINGONBERRIES (sweetened preserve 45 g sugar)
  2560184, // WILD LINGONBERRY SAUCE (sweetened sauce 41.7 g sugar)
  2068438, // MACKEREL (518 mg Na canned brined low-fat mackerel vs fresh Atlantic mackerel)
  2612441, // CLASSIC MARZIPAN DARK CHOCOLATE FILLED WITH MARZIPAN -> marzipan
  170699, // Fast foods, potato, mashed -> mashed
  173865, // Ham, minced (1240 mg Na cured deli ham) -> minced pork
  2433755, // MUSHROOMS (7 kcal, 119 mg Na canned mushrooms in brine)
  1930147, // MUSTARD SEEDS (500 kcal, 0 g P, 0 g C serving-size rounding distortion)
  172335, // Oil, nutmeg butter -> nutmeg
  474641, // OIL (833 mg Na seasoned/corrupted oil)
  2438059, // ONION (289 kcal, 59.4 g C dehydrated onion vs fresh onion)
  2639764, // PEELED SHRIMP (35 kcal, 6.76 g P — ~3x too low vs real shrimp)
  1889244, // PEPPER (333 kcal, 0 g P, 0 g F rounded Branded spice)
  2156403, // PINCH OF GRINCH RAW GREEN SUGAR COOKIE DOUGH -> pepper and a pinch of sugar
  2708724, // Bao bun -> per bun
  2526071, // Pork Belly Skins -> pork belly
  2706192, // Pork sausage, reduced fat -> pork fat
  168320, // HORMEL ALWAYS TENDER Boneless Pork Loin (solution-enhanced 358 mg Na)
  2709510, // Potato patty -> potato
  1864190, // POTATOES (352 kcal, 2220 mg Na dehydrated boxed potato mix)
  171632, // Sausage, pork and turkey, pre-cooked -> pre-cooked
  173472, // Horseradish, prepared -> prepared / prepared lutefisk
  174305, // Tofu, salted and fermented (fuyu) -> prepared fermented rakfisk fillets
  2434776, // PREPARED HORSERADISH (0 kcal / 0 g carbs rounded)
  2009907, // RASPBERRIES (sweetened in syrup: 106 kcal, 21.8 g sugar)
  169303, // Sweet potato leaves, raw -> raw potato
  2705587, // Cocoa powder, not reconstituted -> reconstituted
  2406937, // RED CABBAGE (jarred 523 mg Na, 54 kcal vs fresh red cabbage)
  2029555, // RED CHILLI IN BRINE -> red chilli
  172240, // Vinegar, red wine -> red wine
  718984, // SUGARFREE THROAT LOZENGES WITH REDCURRANT JUICE -> redcurrant
  2606643, // REINDEER GINGERBREAD KIT -> reindeer / reindeer roast / reindeer saddle
  2706579, // Meat loaf, NS as to type of meat -> reindeer meat / salted meat
  2709268, // Rhubarb (sweetened stewed 73 kcal, 14.4 g sugar vs raw rhubarb)
  2678710, // RICE PUDDING (47 kcal diluted/mislabeled)
  173182, // Beverages, rich chocolate, powder -> rich
  1911167, // ROSEMARY SPRIG BALSAMIC DRESSING -> rosemary sprig
  2162651, // SALT (1330 g carbs per 100 g physically impossible)
  2706261, // Fish, herring (breaded/cooked 7.79 g carbs, 357 mg Na) -> salt herring
  2554046, // SALTED SMOKED HERRING FILLETS (5 mg Na corrupted + smoked)
  2665262, // SEA SALT (500 kcal, 25 g P/F/C/fiber corrupted label)
  2376111, // YOGURT SHALLOT DIP WITH LABNEH & SHALLOTS -> shallot
  2706180, // Head cheese -> sheep's head
  1899566, // SHRIMP (47 kcal, 11.8 g P — ~2x too low vs real shrimp)
  2706084, // Chicken skin -> skin on
  747443, // Beans, Dry, Small Red (0% moisture) -> small potatoes
  2705889, // Pork bacon, smoked or cured, cooked -> smoked pork
  2706230, // Fish, smoked -> smoked reindeer
  2709424, // Potato chips, sour cream and onion flavored -> sour cream and new potatoes
  1991015, // LIGHT SPONGE CANDY -> sponge
  173517, // Babyfood, apples with ham, strained -> strained
  168944, // Wheat flour, whole-grain, soft wheat -> strong wheat flour
  2707988, // Cookie, sugar or plain, sugar free -> sugar
  2708280, // Pretzels, soft, from frozen, cinnamon sugar coated -> sugar and cinnamon
  2150456, // SYRUP (102 g carbs per 100 g physically impossible)
  170883, // Milk shakes, thick chocolate -> thick
  2293024, // TOMATO (all null nutrients)
  2708013, // Pie, vanilla cream -> vanilla cream
  170264, // Ice creams, BREYERS, No Sugar Added, Vanilla -> vanilla sugar
  2705916, // Venison sausage -> venison / venison roast
  2047057, // WATER (42 kcal, 10.8 g sugar sweetened beverage)
  175096, // Beverages, water, tap, well -> well chilled
  1863585, // WHEAT FLOUR (467 kcal, 20 g fat, 800 mg Na biscuit/pastry mix)
  2242219, // WHITE WINE VINEGAR (133 kcal / 0 g macros corrupted)
  2710053, // Fried mushrooms -> wild mushrooms
  2707422, // Wasabi peas -> yellow peas
  // Physically impossible or rounded-to-zero Branded spices, herbs, and leaveners
  2157235, // BLACK PEPPER (167 g carbs / 0 kcal)
  2427024, // BAKING POWDER (0 kcal / 0 g carbs)
  2103259, // BAY LEAF (0 kcal)
  2642856, // BAY LEAVES (0 kcal)
  2546173, // BLACK PEPPERCORNS (0 kcal)
  2670757, // CARAWAY (0 kcal)
  579075, // CARAWAY SEEDS (0 kcal)
  579066, // CARDAMOM (0 kcal)
  2673992, // CHIVES (0 kcal)
  2670917, // CINNAMON (0 kcal)
  2128958, // CLOVES GROUND (0 kcal)
  2524154, // CURRY POWDER (0 kcal)
  1132945, // DIJON MUSTARD (0 kcal)
  2072227, // FRESH CHOPPED PARSLEY (0 kcal)
  2127806, // GINGER (0 kcal)
  402666, // GROUND ALLSPICE (0 kcal)
  384273, // GROUND CARDAMOM (0 kcal)
  579072, // GROUND CLOVES (0 kcal)
  384464, // GROUND NUTMEG (0 kcal)
  2438529, // LEMON JUICE (0 kcal)
  2670943, // PARSLEY (0 kcal)
  2670766, // THYME (0 kcal)
  2670755, // WHOLE ALLSPICE (0 kcal)
  399185, // WHOLE BLACK PEPPERCORNS (0 kcal)
])

/**
 * Ingredient keys excluded even when their FDC ID is valid for another key
 * (for example active dry yeast mapped to fresh compressed yeast, or ambiguous
 * compound/either-or ingredient strings).
 */
export const BLOCKED_KEYS = new Set([
  'fresh yeast',
  'gáhkku flatbread',
  'barley or wheat flour',
  'salt and black pepper',
  'salt and pepper',
])

/**
 * Composite, fast-food, or wrong-ingredient FDC names that must never appear
 * bound to a Norcook culinary ingredient.
 */
export const FORBIDDEN_FDC_PATTERNS = [
  /\bmcdonalds\b/i,
  /\bfast foods?\b/i,
  /\bcape cod\b/i,
  /\bgingerbread kit\b/i,
  /\bgrinch\b/i,
  /\bhash brown\b/i,
  /\bimitation crab\b/i,
  /\bkimchi\b/i,
  /\bbabyfood\b/i,
  /\bfrankfurter\b/i,
  /\bmeat loaf\b/i,
  /\bmutton loaf\b/i,
  /\bchicken skin\b/i,
  /\bwasabi peas\b/i,
  /\bmilk shakes?\b/i,
  /\blozenges?\b/i,
  /\bkombucha\b/i,
  /\bcatsup\b/i,
  /\bflaxseed\b/i,
  /\bitalian ice\b/i,
  /\bbreyers\b/i,
  /\bfried mushrooms\b/i,
  /\bpickles,\s*cucumber\b/i,
  /\bbao bun\b/i,
  /\btofu,\s*salted\b/i,
  /\bblood sausage\b/i,
  /\bvenison sausage\b/i,
  /\bhead cheese\b/i,
  /\bpeanuts,\s*boiled\b/i,
  /\boctopus\b/i,
  /\bfrench fries\b/i,
  /\bsugar free\b/i,
  /\bdehydrated\b/i,
  /\bantelope\b/i,
  /\bbirch beer\b/i,
  /\bpotato chips\b/i,
  /\bbalsamic dressing\b/i,
  /\blabneh\b/i,
  /\bsponge candy\b/i,
  /\bsweet potato leaves\b/i,
  /\bpretzels\b/i,
  /\bpie,\s*vanilla cream\b/i,
  /\bcrisp,\s*apple\b/i,
  /\bsandwich\b/i,
  /\bbeans,\s*dry\b/i,
  /\bice cream\b/i,
  /\bherbal tea\b/i,
  /\bshrimp cocktail\b/i,
  /\bcereal/i,
]

export function isValidFdcBinding(key, entry) {
  if (!entry || entry.resolved === false || !entry.per100g) return false
  const normalizedKey = String(key).toLowerCase().trim()
  if (BLOCKED_KEYS.has(normalizedKey)) return false
  if (entry.fdcId != null && BLOCKED_FDC_IDS.has(Number(entry.fdcId))) return false

  const fdcName = String(entry.name ?? '')
  for (const pattern of FORBIDDEN_FDC_PATTERNS) {
    if (pattern.test(fdcName)) return false
  }

  const p = entry.per100g
  if (typeof p.kcal !== 'number' || !Number.isFinite(p.kcal) || p.kcal < 0 || p.kcal > 905) {
    return false
  }

  const protein = typeof p.protein_g === 'number' ? p.protein_g : 0
  const fat = typeof p.fat_g === 'number' ? p.fat_g : 0
  const carbs = typeof p.carbs_g === 'number' ? p.carbs_g : 0
  const fiber = typeof p.fiber_g === 'number' ? p.fiber_g : 0
  const sugar = typeof p.sugar_g === 'number' ? p.sugar_g : 0
  const kcal = p.kcal

  for (const val of [protein, fat, carbs, fiber, sugar]) {
    if (!Number.isFinite(val) || val < 0 || val > 100) return false
  }
  if (protein + fat + carbs > 102) return false
  if (typeof p.fiber_g === 'number' && typeof p.carbs_g === 'number' && fiber > carbs + 0.5) {
    return false
  }
  if (typeof p.sugar_g === 'number' && typeof p.carbs_g === 'number' && sugar > carbs + 1.0) {
    return false
  }
  if (kcal > 100 && protein + fat + carbs === 0) return false
  if (carbs >= 25 && kcal === 0) return false
  if (protein >= 10 && kcal === 0) return false
  if (kcal === 0 && !/\b(?:salt|water)\b/i.test(normalizedKey)) return false

  const isAlcoholOrAcid = /\b(?:wine|vinegar|vanilla)\b/i.test(normalizedKey)
  if (!isAlcoholOrAcid) {
    const maxPlausibleKcal = (protein * 4 + carbs * 4 + fat * 9) * 1.3 + 35
    if (kcal > maxPlausibleKcal) return false
  }

  if (/^(?:cold\s+|boiling\s+)?water\b/i.test(normalizedKey) && (kcal > 0 || sugar > 0)) {
    return false
  }
  if (/\bsalt\b/i.test(normalizedKey) && !/\b(?:cod|fish|butter|sugar)\b/i.test(normalizedKey)) {
    if (kcal > 10 || fat > 1 || carbs > 5) return false
  }

  return true
}

async function main() {
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
  const dictionaryPath =
    process.env.DICTIONARY_PATH ||
    process.argv[2] ||
    path.join(repoRoot, 'lib', 'data', 'ingredient-dictionary.json')
  const outPath = path.join(repoRoot, 'lib', 'data', 'ingredient-nutrition.json')

  const dictionary = JSON.parse(await readFile(dictionaryPath, 'utf8'))

  const siteEntries = Object.entries(dictionary.entries ?? {}).filter(
    ([, entry]) => Array.isArray(entry.sites) && entry.sites.includes(SITE_ID),
  )

  const resolved = {}
  let rejected = 0
  for (const [key, entry] of siteEntries) {
    if (!entry.resolved || !entry.per100g) continue
    if (!isValidFdcBinding(key, entry)) {
      rejected += 1
      continue
    }
    resolved[key] = {
      display: entry.display ?? key,
      fdcId: entry.fdcId ?? null,
      name: entry.name ?? null,
      dataType: entry.dataType ?? null,
      confidence: entry.confidence ?? null,
      per100g: entry.per100g,
    }
  }

  const artifact = {
    source: 'TrueAPI portfolio ingredient dictionary (USDA FoodData Central)',
    attribution: 'Nutrition data: USDA FoodData Central',
    sourceUrl: 'https://fdc.nal.usda.gov',
    fetchedAt: dictionary.fetchedAt ?? null,
    coverage: { resolved: Object.keys(resolved).length, total: siteEntries.length },
    entries: resolved,
  }

  await writeFile(outPath, `${JSON.stringify(artifact, null, 2)}\n`, 'utf8')

  console.log(
    `[build-nutrition] ${artifact.coverage.resolved}/${artifact.coverage.total} ` +
      `site ingredients resolved (${rejected} mismatched/invalid FDC entries excluded); wrote ${path.relative(repoRoot, outPath)} ` +
      `(fetchedAt ${artifact.fetchedAt ?? 'unknown'})`,
  )

  if (artifact.coverage.resolved === 0 && artifact.coverage.total > 0) {
    console.error('[build-nutrition] no site ingredients resolved — refusing to ship an empty artifact')
    process.exit(1)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  await main()
}
