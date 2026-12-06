// Generates lib/palette-generated.js (deterministic: same output every run).
//   node scripts/generate-palettes.mjs
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import curated from "../lib/palette-curated.js";

const PER_CATEGORY = 42;

// --- seeded random (mulberry32) ---
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function hslHex(h, s, l) {
  h = ((h % 360) + 360) % 360; s = clamp(s, 0, 100) / 100; l = clamp(l, 0, 100) / 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const to = (x) => Math.round(x * 255).toString(16).padStart(2, "0");
  return (to(f(0)) + to(f(8)) + to(f(4))).toUpperCase();
}
function lab(hex) {
  const c = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const X = (0.4124 * c[0] + 0.3576 * c[1] + 0.1805 * c[2]) / 0.95047;
  const Y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const Z = (0.0193 * c[0] + 0.1192 * c[1] + 0.9505 * c[2]) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
const dE = (a, b) => { const x = lab(a), y = lab(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
const lum = (hex) => lab(hex)[0];

const R = (r, a, b) => a + r() * (b - a);
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const jit = (r, v) => (r() - 0.5) * 2 * v;
const spread = (r, base, step, n = 5) => Array.from({ length: n }, (_, i) => base + (i - (n - 1) / 2) * step + jit(r, 6));
const shuffle = (r, arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const byLight = (cols, dir = 1) => cols.sort((a, b) => dir * (lum(a) - lum(b)));

const RECIPES = {
  Pastel: (r) => { const b = R(r, 0, 360), st = pick(r, [30, 55, 75, 110]); return spread(r, b, st).map((h) => hslHex(h, R(r, 45, 85), R(r, 78, 92))); },
  Vintage: (r) => { const b = pick(r, [8, 20, 35, 170, 195, 330]); return byLight(spread(r, b, 22).map((h, i) => hslHex(h + (i % 2 ? 20 : 0), R(r, 22, 48), 28 + i * 11 + jit(r, 4)))); },
  Retro: (r) => { const hs = shuffle(r, [8, 22, 38, 46, 175, 190, 350]).slice(0, 3); return [hslHex(hs[0], R(r, 60, 80), R(r, 45, 58)), hslHex(hs[1], R(r, 60, 85), R(r, 50, 62)), hslHex(hs[2], R(r, 55, 80), R(r, 40, 55)), hslHex(45 + jit(r, 5), R(r, 50, 70), R(r, 86, 93)), hslHex(pick(r, [18, 200, 260]), R(r, 25, 45), R(r, 14, 24))]; },
  Warm: (r) => { const b = R(r, -15, 40); return spread(r, b, 14).map((h, i) => hslHex(h, R(r, 55, 92), 30 + i * 11 + jit(r, 5))); },
  Cold: (r) => { const b = R(r, 185, 245); return shuffle(r, spread(r, b, 17).map((h, i) => hslHex(h, R(r, 40, 85), 28 + i * 12 + jit(r, 5)))); },
  Earth: (r) => { const b = R(r, 18, 40); return byLight(spread(r, b, 8).map((h, i) => hslHex(i === 3 ? 85 + jit(r, 10) : h, R(r, 18, 50), 20 + i * 11 + jit(r, 4)))); },
  Neon: (r) => { const b = R(r, 0, 360); const hs = [b, b + 70 + jit(r, 25), b + 160 + jit(r, 25), b + 250 + jit(r, 25)]; return [hslHex(pick(r, [250, 270, 230]), R(r, 40, 70), R(r, 7, 14)), ...hs.map((h) => hslHex(h, R(r, 92, 100), R(r, 50, 62)))]; },
  Dark: (r) => { const b = R(r, 0, 360); return [hslHex(b, R(r, 15, 45), R(r, 5, 10)), hslHex(b + jit(r, 10), R(r, 18, 45), R(r, 12, 18)), hslHex(b + jit(r, 15), R(r, 20, 45), R(r, 22, 30)), hslHex(b + 30 + jit(r, 20), R(r, 25, 55), R(r, 45, 60)), hslHex(b + 180 + jit(r, 30), R(r, 60, 90), R(r, 55, 66))]; },
  Nature: (r) => { const b = R(r, 80, 150); return byLight([hslHex(b, R(r, 35, 60), R(r, 14, 24)), hslHex(b + 10, R(r, 30, 55), R(r, 28, 38)), hslHex(b - 15, R(r, 25, 50), R(r, 45, 58)), hslHex(b - 30, R(r, 25, 45), R(r, 68, 80)), hslHex(pick(r, [28, 40, 12]), R(r, 45, 75), R(r, 45, 62))]); },
  Sunset: (r) => { const hs = [270 + jit(r, 20), 328 + jit(r, 14), 357 + jit(r, 10), 22 + jit(r, 8), 44 + jit(r, 8)]; return hs.map((h, i) => hslHex(h, R(r, 62, 90), 26 + i * 12 + jit(r, 4))); },
  Ocean: (r) => { const b = R(r, 178, 220); return spread(r, b, 9).map((h, i) => hslHex(h, R(r, 45, 85), 18 + i * 17 + jit(r, 3))); },
  Summer: (r) => { const b = R(r, 0, 360); return shuffle(r, [b, b + 55, b + 120, b + 190, b + 270].map((h) => hslHex(h, R(r, 72, 96), R(r, 52, 72)))); },
  Autumn: (r) => { const b = R(r, 6, 26); return byLight([hslHex(b, R(r, 60, 85), R(r, 20, 30)), hslHex(b + 8, R(r, 65, 85), R(r, 33, 44)), hslHex(b + 20, R(r, 70, 90), R(r, 46, 56)), hslHex(b + 32, R(r, 65, 85), R(r, 58, 68)), hslHex(pick(r, [68, 75, 90]), R(r, 25, 45), R(r, 30, 45))]); },
  Spring: (r) => { const hs = [R(r, 85, 130), R(r, 130, 160), R(r, 335, 355), R(r, 20, 45), R(r, 50, 62)]; return shuffle(r, hs.map((h) => hslHex(h, R(r, 45, 78), R(r, 62, 84)))); },
  Winter: (r) => { const b = R(r, 195, 235); return [hslHex(b + 20, R(r, 45, 70), R(r, 14, 24)), hslHex(b + 10, R(r, 35, 60), R(r, 32, 44)), hslHex(b, R(r, 30, 55), R(r, 56, 68)), hslHex(b - 10, R(r, 30, 60), R(r, 78, 88)), hslHex(b - 10, R(r, 20, 45), R(r, 93, 97))]; },
  Wedding: (r) => [hslHex(pick(r, [345, 355, 10]), R(r, 40, 70), R(r, 82, 90)), hslHex(R(r, 340, 20), R(r, 35, 65), R(r, 72, 82)), hslHex(40 + jit(r, 10), R(r, 30, 55), R(r, 90, 95)), hslHex(R(r, 95, 140), R(r, 15, 32), R(r, 62, 76)), hslHex(40 + jit(r, 6), R(r, 38, 55), R(r, 52, 66))],
  Minimalist: (r) => { const h = R(r, 0, 360), a = pick(r, [10, 25, 140, 200, 350]); return [hslHex(h, R(r, 3, 12), R(r, 94, 97)), hslHex(h, R(r, 3, 12), R(r, 82, 88)), hslHex(h, R(r, 3, 12), R(r, 58, 68)), hslHex(h, R(r, 4, 14), R(r, 22, 34)), hslHex(a, R(r, 28, 48), R(r, 55, 68))]; },
  Aesthetic: (r) => { const hs = shuffle(r, [345, 15, 275, 150, 38, 200]).slice(0, 5); return hs.map((h) => hslHex(h + jit(r, 8), R(r, 22, 48), R(r, 62, 88))); },
  Sky: (r) => [hslHex(R(r, 212, 222), R(r, 60, 80), R(r, 30, 40)), hslHex(R(r, 203, 212), R(r, 65, 85), R(r, 50, 60)), hslHex(R(r, 195, 205), R(r, 70, 90), R(r, 72, 80)), hslHex(R(r, 195, 205), R(r, 60, 90), R(r, 88, 94)), hslHex(R(r, 15, 42), R(r, 70, 90), R(r, 78, 86))],
  Forest: (r) => { const b = R(r, 105, 160); return [hslHex(b, R(r, 40, 65), R(r, 8, 14)), hslHex(b + 5, R(r, 40, 65), R(r, 17, 24)), hslHex(b + 10, R(r, 35, 60), R(r, 28, 36)), hslHex(b - 10, R(r, 30, 50), R(r, 45, 56)), hslHex(pick(r, [25, 32, 80]), R(r, 30, 55), R(r, 30, 44))]; },
  Floral: (r) => [hslHex(R(r, 335, 352), R(r, 60, 85), R(r, 78, 88)), hslHex(R(r, 340, 358), R(r, 65, 90), R(r, 66, 76)), hslHex(R(r, 270, 295), R(r, 40, 65), R(r, 62, 74)), hslHex(R(r, 45, 55), R(r, 70, 95), R(r, 70, 80)), hslHex(R(r, 100, 140), R(r, 30, 55), R(r, 30, 42))],
  Food: (r) => [hslHex(R(r, 2, 10), R(r, 65, 80), R(r, 42, 52)), hslHex(R(r, 40, 48), R(r, 80, 95), R(r, 55, 65)), hslHex(R(r, 90, 115), R(r, 40, 60), R(r, 38, 48)), hslHex(R(r, 24, 32), R(r, 45, 65), R(r, 30, 40)), hslHex(R(r, 38, 46), R(r, 45, 70), R(r, 88, 94))],
  Luxury: (r) => [hslHex(R(r, 0, 360), R(r, 15, 35), R(r, 5, 10)), hslHex(pick(r, [155, 350, 262, 215]), R(r, 45, 65), R(r, 15, 24)), hslHex(pick(r, [155, 350, 262, 215]), R(r, 30, 50), R(r, 32, 42)), hslHex(R(r, 40, 46), R(r, 48, 65), R(r, 52, 62)), hslHex(R(r, 38, 46), R(r, 25, 45), R(r, 88, 94))],
  Light: (r) => { const hs = shuffle(r, [5, 30, 55, 140, 190, 215, 270, 330]).slice(0, 5); return hs.map((h) => hslHex(h + jit(r, 10), R(r, 38, 75), R(r, 86, 96))); },
  Earthy: (r) => [hslHex(R(r, 68, 78), R(r, 28, 42), R(r, 28, 38)), hslHex(R(r, 12, 20), R(r, 45, 58), R(r, 42, 52)), hslHex(R(r, 34, 42), R(r, 38, 55), R(r, 70, 80)), hslHex(R(r, 90, 110), R(r, 14, 26), R(r, 56, 66)), hslHex(R(r, 18, 26), R(r, 30, 42), R(r, 18, 26))],
  Boho: (r) => [hslHex(R(r, 12, 20), R(r, 45, 60), R(r, 50, 58)), hslHex(R(r, 38, 46), R(r, 55, 72), R(r, 60, 68)), hslHex(R(r, 30, 40), R(r, 45, 65), R(r, 84, 92)), hslHex(R(r, 95, 125), R(r, 15, 30), R(r, 60, 70)), hslHex(R(r, 340, 360), R(r, 20, 40), R(r, 36, 44))],
  Cyberpunk: (r) => [hslHex(R(r, 235, 260), R(r, 60, 85), R(r, 6, 12)), hslHex(R(r, 262, 275), R(r, 75, 90), R(r, 32, 42)), hslHex(R(r, 320, 336), R(r, 90, 100), R(r, 52, 60)), hslHex(R(r, 175, 190), R(r, 90, 100), R(r, 55, 62)), hslHex(R(r, 52, 58), R(r, 92, 100), R(r, 58, 64))],
  Tropical: (r) => shuffle(r, [hslHex(R(r, 330, 345), R(r, 85, 100), R(r, 52, 62)), hslHex(R(r, 20, 30), R(r, 90, 100), R(r, 50, 58)), hslHex(R(r, 46, 54), R(r, 90, 100), R(r, 52, 60)), hslHex(R(r, 140, 155), R(r, 70, 90), R(r, 30, 40)), hslHex(R(r, 178, 190), R(r, 80, 95), R(r, 42, 52))]),
  Christmas: (r) => [hslHex(R(r, 352, 360), R(r, 70, 85), R(r, 36, 44)), hslHex(R(r, 148, 158), R(r, 55, 72), R(r, 18, 26)), hslHex(R(r, 40, 48), R(r, 35, 55), R(r, 90, 95)), hslHex(R(r, 42, 48), R(r, 60, 75), R(r, 48, 58)), hslHex(R(r, 195, 210), R(r, 15, 30), R(r, 72, 82))],
  Monochrome: (r) => { const h = R(r, 0, 360), s = pick(r, [8, 25, 45, 65]) + jit(r, 8); return Array.from({ length: 5 }, (_, i) => hslHex(h + jit(r, 4), s + i * 2, 12 + i * 19 + jit(r, 3))); },
};

const WORDS = {
  _adj: ["Gentle", "Bright", "Quiet", "Golden", "Hidden", "Velvet", "Wild", "Sweet", "Silent", "Misty", "Fresh", "Lazy", "Lucky", "Bold", "Calm", "Dreamy", "Honest", "Little", "Royal", "Sunny", "Tender", "Warm", "Crisp", "Cosmic"],
  Pastel: { a: ["Soft", "Powder", "Cloud", "Sugar", "Whisper", "Candy", "Gentle", "Milky", "Dreamy", "Baby", "Airy", "Silk"], n: ["Marshmallow", "Macaron", "Sorbet", "Blossom", "Cupcake", "Parfait", "Taffy", "Meringue", "Lollipop", "Petal", "Bubblegum", "Gelato"] },
  Vintage: { a: ["Faded", "Antique", "Worn", "Old", "Dusty", "Heirloom", "Sepia", "Aged", "Timeworn", "Classic", "Gilded", "Parlor"], n: ["Postcard", "Locket", "Letter", "Quilt", "Gramophone", "Library", "Teacup", "Attic", "Daguerreotype", "Ribbon", "Journal", "Lace"] },
  Retro: { a: ["Groovy", "Radio", "Disco", "Diner", "Boogie", "Arcade", "Funky", "Polaroid", "Jukebox", "Shag", "Mod", "Cassette"], n: ["Sundae", "Roller Rink", "Pinball", "Sunburst", "Cruiser", "Soda Pop", "Boombox", "Lava Lamp", "Matinee", "Vinyl", "Wagon", "Rewind"] },
  Warm: { a: ["Toasty", "Glowing", "Cozy", "Spiced", "Amber", "Fireside", "Ember", "Honeyed", "Radiant", "Blazing", "Cinnamon", "Saffron"], n: ["Hearth", "Campfire", "Marmalade", "Chai", "Biscuit", "Lantern", "Cider", "Toffee", "Blanket", "Bonfire", "Caramel", "Spice"] },
  Cold: { a: ["Icy", "Frosted", "Crisp", "Breezy", "Polar", "Glassy", "Silver", "Misty", "Chilled", "Azure", "Arctic", "Minty"], n: ["Breeze", "Glacier", "Lagoon", "Drizzle", "Fjord", "Mist", "Slate", "Rain", "Frost", "Dusk", "Stream", "Peak"] },
  Earth: { a: ["Rustic", "Clay", "Sandy", "Dusty", "Mossy", "Stone", "Rooted", "Weathered", "Barn", "Adobe", "Loamy", "Cedar"], n: ["Canyon", "Terrace", "Pottery", "Dune", "Trail", "Mesa", "Hearthstone", "Ridge", "Bark", "Kiln", "Plateau", "Burrow"] },
  Neon: { a: ["Electric", "Laser", "Cyber", "Glow", "Turbo", "Synth", "Pixel", "Hyper", "Plasma", "Volt", "Techno", "Flash"], n: ["Highway", "Arcade", "Skyline", "Circuit", "Rave", "Grid", "Wave", "Signal", "Strobe", "Matrix", "Pulse", "Hologram"] },
  Dark: { a: ["Midnight", "Shadow", "Raven", "Onyx", "Moonless", "Smoky", "Inky", "Noir", "Obsidian", "Gothic", "Coal", "Eclipse"], n: ["Alley", "Velvet", "Cellar", "Orbit", "Tower", "Whisper", "Crypt", "Harbor", "Storm", "Cinder", "Abyss", "Lounge"] },
  Nature: { a: ["Forest", "Mossy", "Leafy", "Woodland", "Fern", "Meadow", "Wild", "Evergreen", "Sprouting", "Mountain", "Dewy", "Verdant"], n: ["Canopy", "Glade", "Brook", "Thicket", "Grove", "Hollow", "Clearing", "Orchard", "Trail", "Valley", "Garden", "Pine"] },
  Sunset: { a: ["Fading", "Rosy", "Golden", "Dusky", "Crimson", "Burning", "Twilight", "Violet", "Peachy", "Flaming", "Amber", "Glowing"], n: ["Horizon", "Boulevard", "Afterglow", "Skyline", "Cliffside", "Pier", "Gradient", "Embers", "Sunset", "Mirage", "Overlook", "Evening"] },
  Ocean: { a: ["Deep", "Azure", "Coral", "Salty", "Tidal", "Pacific", "Turquoise", "Lagoon", "Seaside", "Aqua", "Marine", "Drifting"], n: ["Current", "Harbor", "Shoreline", "Reef", "Wave", "Bay", "Anchor", "Tide", "Cove", "Sailboat", "Seabed", "Surf"] },
  Summer: { a: ["Sunny", "Tropical", "Juicy", "Splashy", "Poolside", "Zesty", "Beachy", "Bright", "Citrus", "Lively", "Carefree", "Balmy"], n: ["Lemonade", "Popsicle", "Getaway", "Smoothie", "Parasol", "Boardwalk", "Picnic", "Mango", "Flip-Flop", "Festival", "Daydream", "Fiesta"] },
  Autumn: { a: ["Harvest", "Russet", "Crisp", "Maple", "Golden", "Fallen", "Spiced", "Rustling", "Amber", "Cider", "Burnished", "Copper"], n: ["Leaves", "Orchard", "Pumpkin Patch", "Woodpile", "Scarecrow", "Pathway", "Hayride", "Forest", "Sweater", "Bonfire", "Acorn", "Lane"] },
  Spring: { a: ["Fresh", "Budding", "Blooming", "Morning", "Dewy", "Tender", "Sprouting", "Breezy", "Lively", "Petal", "Rainy", "Cheerful"], n: ["Garden", "Tulip", "Meadow", "Greenhouse", "Orchard", "Blossom", "Seedling", "Daffodil", "Brook", "Picnic", "Showers", "Lilac"] },
  Winter: { a: ["Frosty", "Snowy", "Silent", "Icy", "Pine", "Wintry", "Crystal", "Hushed", "Northern", "Cozy", "Glacial", "Starlit"], n: ["Cabin", "Snowdrift", "Evergreen", "Fireplace", "Aurora", "Mittens", "Icicle", "Sleigh", "Hearth", "Frostbite", "Blizzard", "Lodge"] },
  Wedding: { a: ["Blushing", "Ivory", "Tender", "Elegant", "Romantic", "Pearl", "Gilded", "Graceful", "Lacy", "Rosewater", "Timeless", "Angelic"], n: ["Bouquet", "Vow", "Garden Party", "Veil", "Champagne", "Ribbon", "Aisle", "Peony", "Toast", "Ballroom", "Invitation", "Keepsake"] },
  Minimalist: { a: ["Hushed", "Dusty", "Faint", "Washed", "Softened", "Foggy", "Calm", "Smoky", "Subtle", "Weathered", "Gentle", "Ashen"], n: ["Linen", "Pebble", "Dust", "Fog", "Harbor", "Paper", "Cloud", "Stone", "Sage", "Ash", "Canvas", "Drift"] },
  Aesthetic: { a: ["Dreamy", "Soft", "Hazy", "Pinterest", "Cozy", "Daydream", "Gentle", "Muted", "Velvet", "Moody", "Glowy", "Whimsical"], n: ["Journal", "Mood Board", "Playlist", "Sunday", "Polaroid", "Candle", "Latte", "Window", "Notebook", "Diary", "Bookshelf", "Haze"] },
  Sky: { a: ["Clear", "Cloudy", "Morning", "Dawn", "Open", "Endless", "Pale", "Bright", "Stormy", "Skyward", "Airy", "Cirrus"], n: ["Horizon", "Daybreak", "Cloudbank", "Zenith", "Drift", "Blue Hour", "Skyline", "Contrail", "Altitude", "Jet Stream", "Breeze", "Heaven"] },
  Forest: { a: ["Deep", "Hidden", "Ancient", "Mossy", "Shaded", "Quiet", "Misty", "Dense", "Evergreen", "Pine", "Wild", "Lush"], n: ["Woods", "Canopy", "Understory", "Hollow", "Thicket", "Trail", "Grove", "Glen", "Timber", "Fern Bed", "Clearing", "Ridge"] },
  Floral: { a: ["Blooming", "Wild", "Garden", "Petal", "Fragrant", "Blushing", "Spring", "Tender", "Pressed", "Rosy", "Dewy", "Lavish"], n: ["Bouquet", "Peony", "Orchard", "Wreath", "Lilac", "Meadow", "Corsage", "Greenhouse", "Tulip", "Posy", "Daisy Chain", "Blossom"] },
  Food: { a: ["Fresh", "Spicy", "Sweet", "Savory", "Zesty", "Toasted", "Ripe", "Sizzling", "Creamy", "Rustic", "Smoky", "Juicy"], n: ["Pantry", "Brunch", "Bakery", "Market", "Kitchen", "Picnic", "Salsa", "Dessert", "Harvest", "Spice Rack", "Tartine", "Feast"] },
  Luxury: { a: ["Royal", "Gilded", "Velvet", "Opulent", "Regal", "Noble", "Imperial", "Platinum", "Sovereign", "Exquisite", "Black Tie", "Grand"], n: ["Suite", "Crest", "Penthouse", "Gala", "Monogram", "Atelier", "Jewel Box", "Lounge", "Heirloom", "Estate", "Couture", "Reserve"] },
  Light: { a: ["Airy", "Pale", "Sunlit", "Gentle", "Fresh", "Whisper", "Bright", "Soft", "Clean", "Breezy", "Feather", "Silken"], n: ["Linen", "Daylight", "Veil", "Morning", "Cloud", "Mist", "Paper", "Cotton", "Window", "Dawn", "Chiffon", "Glow"] },
  Earthy: { a: ["Grounded", "Olive", "Clay", "Natural", "Sunbaked", "Woven", "Terra", "Mossy", "Sandy", "Rooted", "Raw", "Humble"], n: ["Pottery", "Homestead", "Trail", "Basket", "Cabin", "Adobe", "Hearth", "Orchard", "Terrace", "Kiln", "Ranch", "Burlap"] },
  Boho: { a: ["Free-Spirit", "Wandering", "Desert", "Gypsy", "Sunbaked", "Woven", "Vagabond", "Dreamcatcher", "Macrame", "Sage", "Festival", "Wild"], n: ["Caravan", "Tapestry", "Fringe", "Oasis", "Mesa", "Wanderer", "Bazaar", "Tassel", "Rug", "Hammock", "Pampas", "Sunrise"] },
  Cyberpunk: { a: ["Neon", "Chrome", "Glitch", "Synth", "Digital", "Rogue", "Hacked", "Night", "Android", "Laser", "Binary", "Toxic"], n: ["Alley", "Drone", "Mainframe", "Rain", "Skyscraper", "Hologram", "Overdrive", "Ramen Bar", "Circuit", "Dystopia", "Uplink", "District"] },
  Tropical: { a: ["Island", "Palm", "Lagoon", "Jungle", "Mango", "Coconut", "Paradise", "Flamingo", "Reef", "Sunny", "Parrot", "Hibiscus"], n: ["Punch", "Getaway", "Cocktail", "Cove", "Retreat", "Resort", "Breeze", "Sunset", "Luau", "Hammock", "Bay", "Safari"] },
  Christmas: { a: ["Jolly", "Merry", "Snowy", "Cozy", "Holly", "Festive", "Silent", "Twinkling", "Frosted", "Cheerful", "Starlit", "Candy"], n: ["Wreath", "Stocking", "Garland", "Sleigh", "Mistletoe", "Ornament", "Fireplace", "Gingerbread", "Carol", "Workshop", "Evergreen", "Gift Box"] },
  Monochrome: { a: ["Tonal", "Layered", "Shaded", "Graded", "Inked", "Smooth", "Deep", "Subtle", "Stepped", "Fading", "Soft", "Pure"], n: ["Gradient", "Study", "Ladder", "Wash", "Spectrum", "Fade", "Series", "Scale", "Ombre", "Steps", "Shadow", "Tint"] },
};

const hueName = (hex) => {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (d < 0.08) return null;
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  return h < 15 || h >= 345 ? "red" : h < 40 ? "orange" : h < 68 ? "yellow" : h < 165 ? "green" : h < 200 ? "teal" : h < 255 ? "blue" : h < 290 ? "purple" : "pink";
};

const seenSets = new Set(curated.map((p) => p[2].split(" ").sort().join("")));
const seenNames = new Set(curated.map((p) => p[0].toLowerCase()));
const out = [];
let rejected = 0;

Object.keys(RECIPES).forEach((cat, ci) => {
  const r = rng(1000 + ci * 7919);
  const w = WORDS[cat];
  const combos = shuffle(r, w.a.flatMap((a) => w.n.map((n) => `${a} ${n}`)));
  let made = 0, tries = 0, ni = 0;
  while (made < PER_CATEGORY && tries < 5000) {
    tries++;
    const cols = RECIPES[cat](r);
    if (new Set(cols).size < 5) { rejected++; continue; }
    let ok = true;
    for (let i = 0; i < 5 && ok; i++) for (let j = i + 1; j < 5; j++) if (dE(cols[i], cols[j]) < 9) { ok = false; break; }
    if (!ok) { rejected++; continue; }
    const key = cols.slice().sort().join("");
    if (seenSets.has(key)) continue;
    // reject near-duplicates of what we already have in this category
    seenSets.add(key);
    let name = combos[ni++ % combos.length];
    if (ni > combos.length) name = `${pick(r, WORDS._adj)} ${name}`;
    let base = name, k = 2;
    while (seenNames.has(name.toLowerCase())) name = `${base} ${k++}`;
    seenNames.add(name.toLowerCase());
    out.push([name, cat, cols.join(" ")]);
    made++;
  }
  if (made < PER_CATEGORY) console.warn(cat, "only made", made);
});

const file = join(dirname(fileURLToPath(import.meta.url)), "..", "lib", "palette-generated.js");
writeFileSync(
  file,
  "// AUTO-GENERATED by scripts/generate-palettes.mjs. Do not edit by hand.\nexport default " +
    "[\n" + out.map((p) => "  " + JSON.stringify(p)).join(",\n") + "\n];\n"
);
console.log("generated", out.length, "palettes (+", curated.length, "curated); rejected", rejected);
