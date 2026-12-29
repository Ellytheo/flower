(() => {
  const canvas = document.getElementById("meadow-canvas");
  const ctx = canvas.getContext("2d");
  const bloomCountEl = document.getElementById("bloom-count");
  const floraGridEl = document.getElementById("flora-grid");
  const zonePillEl = document.getElementById("current-zone-pill");
  const minimapTrack = document.getElementById("minimap-track");
  const minimapViewport = document.getElementById("minimap-viewport");
  const floraSearchEl = document.getElementById("flora-search");

  // --- World & Zone Geometry ---
  const WORLD_WIDTH = 6000;
  const ZONES = [
    { id: "meadow", name: "Wildflower Meadow", start: 0, end: 1250 },
    { id: "grove", name: "Magnolia Grove", start: 1250, end: 2450 },
    { id: "pond", name: "Lotus & Water-Lily Pond", start: 2450, end: 3700 },
    { id: "woodland", name: "Woodland & Lily Dell", start: 3700, end: 4850 },
    { id: "garden", name: "Heritage Garden", start: 4850, end: 6000 },
  ];

  // --- 35 Realistic Flower Species ---
  const FLORA_CATALOG = [
    // Magnolias & Grove
    {
      id: "saucer-magnolia",
      name: "Saucer Magnolia",
      latin: "Magnolia × soulangeana",
      zone: "grove",
      zoneLabel: "Magnolia Grove",
      pollinator: "Beetles & Early Bees",
      description: "Large goblet-shaped blossoms with thick, waxy petals blushing rose-pink at the base and creamy ivory at the tips.",
      archetype: "magnolia",
      outer: "#d97b96",
      inner: "#fff6f2",
      center: "#9e7c38",
      stem: "#5c4a3d",
      petals: 9,
      height: 112,
    },
    {
      id: "star-magnolia",
      name: "Star Magnolia",
      latin: "Magnolia stellata",
      zone: "grove",
      zoneLabel: "Magnolia Grove",
      pollinator: "Early Pollinators",
      description: "Radiant star-burst blooms with 14 ribbon-like ivory tepals unfolding on bare woody branches.",
      archetype: "star-magnolia",
      outer: "#f4e9ec",
      inner: "#ffffff",
      center: "#d8b14c",
      stem: "#5a493e",
      petals: 14,
      height: 102,
    },
    {
      id: "japanese-camellia",
      name: "Japanese Camellia",
      latin: "Camellia japonica",
      zone: "grove",
      zoneLabel: "Magnolia Grove",
      pollinator: "Bees & Sunbirds",
      description: "Glossy evergreen foliage framing layered, porcelain-smooth crimson-rose petals around golden stamens.",
      archetype: "peony",
      outer: "#c42d4c",
      inner: "#f06a82",
      center: "#f4c842",
      stem: "#3e623a",
      petals: 14,
      height: 92,
    },
    {
      id: "yoshino-cherry",
      name: "Yoshino Cherry Blossom",
      latin: "Prunus × yedoensis",
      zone: "grove",
      zoneLabel: "Magnolia Grove",
      pollinator: "Honeybees",
      description: "Delicate five-petaled blush blossoms with notched tips and slender ruby-tinted stamens.",
      archetype: "cherry",
      outer: "#f8c9d4",
      inner: "#fff5f7",
      center: "#b83b5e",
      stem: "#5e463c",
      petals: 5,
      height: 105,
    },
    // Lilies
    {
      id: "stargazer-lily",
      name: "Stargazer Lily",
      latin: "Lilium 'Stargazer'",
      zone: "woodland",
      zoneLabel: "Woodland & Lilies",
      pollinator: "Hawk Moths & Bees",
      description: "Dramatic upward-facing crimson-magenta tepals edged in white, speckled with deep spots and rust-red anthers.",
      archetype: "lily",
      outer: "#fff5f8",
      inner: "#c82d63",
      center: "#9b3d20",
      stem: "#426f3e",
      petals: 6,
      height: 96,
      spotted: true,
    },
    {
      id: "tiger-lily",
      name: "Tiger Lily",
      latin: "Lilium lancifolium",
      zone: "woodland",
      zoneLabel: "Woodland & Lilies",
      pollinator: "Swallowtail Butterflies",
      description: "Recurved tangerine-orange petals freckled with dark mahogany spots and long, arching stamens.",
      archetype: "lily",
      outer: "#f7832a",
      inner: "#d94b16",
      center: "#3f2014",
      stem: "#3e6b3a",
      petals: 6,
      height: 104,
      spotted: true,
    },
    {
      id: "calla-lily",
      name: "Calla Lily",
      latin: "Zantedeschia aethiopica",
      zone: "pond",
      zoneLabel: "Lotus Pond",
      pollinator: "Beetles & Hoverflies",
      description: "Sculptural, velvety white spathe curling gracefully around a sunlit golden spadix near the water's edge.",
      archetype: "calla",
      outer: "#ffffff",
      inner: "#dce5d5",
      center: "#f2c138",
      stem: "#4a7c45",
      petals: 1,
      height: 88,
      aquatic: true,
    },
    {
      id: "madonna-lily",
      name: "Madonna Lily",
      latin: "Lilium candidum",
      zone: "woodland",
      zoneLabel: "Woodland & Lilies",
      pollinator: "Bees & Moths",
      description: "Pure alabaster trumpet blooms with luminous golden throats and tall leafy stems.",
      archetype: "lily",
      outer: "#ffffff",
      inner: "#f7f3da",
      center: "#e3b634",
      stem: "#467542",
      petals: 6,
      height: 98,
      spotted: false,
    },
    // Pond Flowers
    {
      id: "sacred-lotus",
      name: "Sacred Lotus",
      latin: "Nelumbo nucifera",
      zone: "pond",
      zoneLabel: "Lotus Pond",
      pollinator: "Bees & Beetles",
      description: "Luminous rose-pink petals cupping a golden seed-pod receptacle, rising above broad, water-repellent pads.",
      archetype: "lotus",
      outer: "#f598b5",
      inner: "#fff1f5",
      center: "#f3c746",
      stem: "#3b6e44",
      petals: 14,
      height: 62,
      aquatic: true,
    },
    {
      id: "white-water-lily",
      name: "White Water Lily",
      latin: "Nymphaea alba",
      zone: "pond",
      zoneLabel: "Lotus Pond",
      pollinator: "Pond Hoverflies",
      description: "Star-like floating alabaster petals resting on a notched emerald lily pad with soft water ripples.",
      archetype: "water-lily",
      outer: "#ffffff",
      inner: "#eef4f0",
      center: "#f4bf36",
      stem: "#386b43",
      petals: 16,
      height: 18,
      aquatic: true,
    },
    {
      id: "blue-water-lily",
      name: "Blue Water Lily",
      latin: "Nymphaea caerulea",
      zone: "pond",
      zoneLabel: "Lotus Pond",
      pollinator: "Bees & Flies",
      description: "Sky-blue pointed petals radiating around a bright amber crown, floating serenely on still pond water.",
      archetype: "water-lily",
      outer: "#699be0",
      inner: "#d8e9fb",
      center: "#f2c138",
      stem: "#356642",
      petals: 15,
      height: 18,
      aquatic: true,
    },
    {
      id: "yellow-flag-iris",
      name: "Yellow Flag Iris",
      latin: "Iris pseudacorus",
      zone: "pond",
      zoneLabel: "Lotus Pond",
      pollinator: "Bumblebees",
      description: "Sword-like reeds framing sunlit golden-yellow falls etched with fine bronze nectar guides.",
      archetype: "iris",
      outer: "#f7c831",
      inner: "#ffe985",
      center: "#8f5916",
      stem: "#467542",
      petals: 6,
      height: 92,
      aquatic: true,
    },
    {
      id: "pickerelweed",
      name: "Pickerelweed",
      latin: "Pontederia cordata",
      zone: "pond",
      zoneLabel: "Lotus Pond",
      pollinator: "Long-tongued Bees",
      description: "Dense lavender-violet flower spikes rising above heart-shaped aquatic leaves along the pond shallows.",
      archetype: "lavender",
      outer: "#7363c4",
      inner: "#a295e6",
      center: "#f0c94d",
      stem: "#3f7044",
      petals: 10,
      height: 76,
      aquatic: true,
    },
    // Daisies
    {
      id: "oxeye-daisy",
      name: "Oxeye Daisy",
      latin: "Leucanthemum vulgare",
      zone: "meadow",
      zoneLabel: "Wildflower Meadow",
      pollinator: "Honeybees & Beetles",
      description: "Crisp ivory rays circling a textured golden-ochre button disc, swaying across open sunlit hills.",
      archetype: "daisy",
      outer: "#ffffff",
      inner: "#f3f5ec",
      center: "#eab228",
      stem: "#487a43",
      petals: 16,
      height: 74,
    },
    {
      id: "shasta-daisy",
      name: "Shasta Daisy",
      latin: "Leucanthemum × superbum",
      zone: "meadow",
      zoneLabel: "Wildflower Meadow",
      pollinator: "Butterflies & Bees",
      description: "Double-layered snowy petals with subtle shadowed undersides and a rich saffron-gold center.",
      archetype: "daisy",
      outer: "#ffffff",
      inner: "#e6ece4",
      center: "#f5be2e",
      stem: "#42733e",
      petals: 22,
      height: 82,
    },
    {
      id: "gerbera-daisy",
      name: "Coral Gerbera Daisy",
      latin: "Gerbera jamesonii",
      zone: "garden",
      zoneLabel: "Heritage Garden",
      pollinator: "Bees & Butterflies",
      description: "Velvety salmon-coral ray florets arranged in a lush double crown around a warm copper-gold eye.",
      archetype: "daisy",
      outer: "#f26b5b",
      inner: "#ffa08c",
      center: "#5c341d",
      stem: "#4a7c45",
      petals: 20,
      height: 78,
    },
    // Meadow & 20+ Additional Types
    {
      id: "field-poppy",
      name: "Field Poppy",
      latin: "Papaver rhoeas",
      zone: "meadow",
      zoneLabel: "Wildflower Meadow",
      pollinator: "Bumblebees & Hoverflies",
      description: "Silky, crinkled scarlet petals with dark basal blotches surrounding a velvety charcoal-purple pod.",
      archetype: "poppy",
      outer: "#e6432e",
      inner: "#b81d13",
      center: "#261b20",
      stem: "#4f7f48",
      petals: 4,
      height: 76,
    },
    {
      id: "wild-lavender",
      name: "Wild Lavender",
      latin: "Lavandula angustifolia",
      zone: "meadow",
      zoneLabel: "Wildflower Meadow",
      pollinator: "Butterflies & Mason Bees",
      description: "Aromatic violet-indigo calyxes stacked along slender silvery-green stems.",
      archetype: "lavender",
      outer: "#7d5bc2",
      inner: "#a58ae0",
      center: "#52388a",
      stem: "#5d7e5c",
      petals: 12,
      height: 78,
    },
    {
      id: "meadow-sunflower",
      name: "Meadow Sunflower",
      latin: "Helianthus annuus",
      zone: "meadow",
      zoneLabel: "Wildflower Meadow",
      pollinator: "Bees & Goldfinches",
      description: "Tall, radiant amber-gold petals framing a Fibonacci-textured chocolate seed disc.",
      archetype: "sunflower",
      outer: "#f7be2a",
      inner: "#df8612",
      center: "#452915",
      stem: "#45703a",
      petals: 22,
      height: 126,
    },
    {
      id: "cornflower",
      name: "Blue Cornflower",
      latin: "Centaurea cyanus",
      zone: "meadow",
      zoneLabel: "Wildflower Meadow",
      pollinator: "Bees & Hoverflies",
      description: "Deep cobalt-blue jagged florets flaring out like miniature trumpets from a scaly green involucre.",
      archetype: "cornflower",
      outer: "#3b6be0",
      inner: "#7ba3f7",
      center: "#233c8a",
      stem: "#557d52",
      petals: 12,
      height: 72,
    },
    {
      id: "buttercup",
      name: "Meadow Buttercup",
      latin: "Ranunculus acris",
      zone: "meadow",
      zoneLabel: "Wildflower Meadow",
      pollinator: "Mining Bees & Flies",
      description: "Glossy, lacquered lemon-yellow petals that catch the sun like tiny mirrors in tall grass.",
      archetype: "poppy",
      outer: "#ffd836",
      inner: "#f0ad16",
      center: "#c9850c",
      stem: "#4a7a45",
      petals: 5,
      height: 58,
    },
    {
      id: "cosmos",
      name: "Garden Cosmos",
      latin: "Cosmos bipinnatus",
      zone: "meadow",
      zoneLabel: "Wildflower Meadow",
      pollinator: "Monarch Butterflies",
      description: "Airy magenta-pink fluted petals dancing atop feathery foliage in the summer wind.",
      archetype: "daisy",
      outer: "#e667a1",
      inner: "#fbd3e6",
      center: "#f0bc2e",
      stem: "#4c7d47",
      petals: 8,
      height: 86,
    },
    {
      id: "purple-coneflower",
      name: "Purple Coneflower",
      latin: "Echinacea purpurea",
      zone: "meadow",
      zoneLabel: "Wildflower Meadow",
      pollinator: "Swallowtails & Bumblebees",
      description: "Drooping rose-lavender rays surrounding a spiky copper-orange central cone.",
      archetype: "coneflower",
      outer: "#c9629e",
      inner: "#e89ec7",
      center: "#b3551e",
      stem: "#457340",
      petals: 12,
      height: 88,
    },
    {
      id: "black-eyed-susan",
      name: "Black-Eyed Susan",
      latin: "Rudbeckia hirta",
      zone: "meadow",
      zoneLabel: "Wildflower Meadow",
      pollinator: "Bees & Painted Ladies",
      description: "Rich marigold-gold rays arching around a prominent velvety espresso-brown dome.",
      archetype: "coneflower",
      outer: "#f5ad1d",
      inner: "#ffd24c",
      center: "#382218",
      stem: "#46703e",
      petals: 13,
      height: 80,
    },
    // Woodland
    {
      id: "bluebell",
      name: "Meadow Bluebell",
      latin: "Hyacinthoides non-scripta",
      zone: "woodland",
      zoneLabel: "Woodland & Lilies",
      pollinator: "Early Bumblebees",
      description: "Arching stems hung with nodding violet-blue bells and curled petal tips.",
      archetype: "bell",
      outer: "#5878d4",
      inner: "#8ba6ed",
      center: "#d8e2ff",
      stem: "#447344",
      petals: 4,
      height: 68,
    },
    {
      id: "foxglove",
      name: "Woodland Foxglove",
      latin: "Digitalis purpurea",
      zone: "woodland",
      zoneLabel: "Woodland & Lilies",
      pollinator: "Carder Bumblebees",
      description: "Tall spires of tubular plum-rose bells speckled inside with pale-ringed spots.",
      archetype: "foxglove",
      outer: "#b8558f",
      inner: "#e8a5cb",
      center: "#5e2143",
      stem: "#477343",
      petals: 7,
      height: 112,
    },
    {
      id: "bleeding-heart",
      name: "Bleeding Heart",
      latin: "Lamprocapnos spectabilis",
      zone: "woodland",
      zoneLabel: "Woodland & Lilies",
      pollinator: "Hummingbirds & Bees",
      description: "Graceful arching sprays of heart-shaped rose-pink lockets tipped with snowy white drops.",
      archetype: "bleeding-heart",
      outer: "#e85d88",
      inner: "#ffffff",
      center: "#c93b66",
      stem: "#4b7b48",
      petals: 5,
      height: 82,
    },
    {
      id: "wood-anemone",
      name: "Wood Anemone",
      latin: "Anemone nemorosa",
      zone: "woodland",
      zoneLabel: "Woodland & Lilies",
      pollinator: "Hoverflies & Bees",
      description: "Starry pearl-white blossoms tinted soft lilac beneath, glowing against dappled woodland moss.",
      archetype: "poppy",
      outer: "#ffffff",
      inner: "#ebe6f5",
      center: "#e8be3c",
      stem: "#467542",
      petals: 6,
      height: 58,
    },
    {
      id: "moth-orchid",
      name: "Woodland Orchid",
      latin: "Phalaenopsis amabilis",
      zone: "woodland",
      zoneLabel: "Woodland & Lilies",
      pollinator: "Orchid Bees",
      description: "Wing-like pearlescent petals with an intricate magenta-gold lip poised along an arching stem.",
      archetype: "orchid",
      outer: "#fff7fb",
      inner: "#f5c2dc",
      center: "#d43d7b",
      stem: "#416e3d",
      petals: 5,
      height: 84,
    },
    {
      id: "blue-hydrangea",
      name: "Blue Hydrangea",
      latin: "Hydrangea macrophylla",
      zone: "woodland",
      zoneLabel: "Woodland & Lilies",
      pollinator: "Bees & Hoverflies",
      description: "Lush, cloud-like globes of periwinkle and sky-blue florets clustered above broad serrated leaves.",
      archetype: "hydrangea",
      outer: "#6996e3",
      inner: "#b8d3fa",
      center: "#eef5ff",
      stem: "#3e6b3b",
      petals: 14,
      height: 88,
    },
    // Heritage Garden
    {
      id: "english-rose",
      name: "English Rose",
      latin: "Rosa 'gallica'",
      zone: "garden",
      zoneLabel: "Heritage Garden",
      pollinator: "Honeybees & Beetles",
      description: "Spiraled, velvety damask-crimson petals unfolding from a deeply fragrant golden heart.",
      archetype: "rose",
      outer: "#d43b5c",
      inner: "#f598ac",
      center: "#941b35",
      stem: "#3d6b38",
      petals: 16,
      height: 88,
    },
    {
      id: "coral-peony",
      name: "Coral Peony",
      latin: "Paeonia lactiflora",
      zone: "garden",
      zoneLabel: "Heritage Garden",
      pollinator: "Bumblebees",
      description: "Ruffled, silk-soft coral-peach bowls brimming with golden stamens and sweet scent.",
      archetype: "peony",
      outer: "#f0757c",
      inner: "#ffd0c7",
      center: "#f4c43f",
      stem: "#43703e",
      petals: 16,
      height: 86,
    },
    {
      id: "dinnerplate-dahlia",
      name: "Crimson Dahlia",
      latin: "Dahlia pinnata",
      zone: "garden",
      zoneLabel: "Heritage Garden",
      pollinator: "Bumblebees & Butterflies",
      description: "Geometric tiers of cupped burgundy-plum petals radiating from a tight, luminous core.",
      archetype: "dahlia",
      outer: "#9c244c",
      inner: "#e35b84",
      center: "#f2b838",
      stem: "#416b3d",
      petals: 24,
      height: 94,
    },
    {
      id: "emperor-tulip",
      name: "Emperor Tulip",
      latin: "Tulipa gesneriana",
      zone: "garden",
      zoneLabel: "Heritage Garden",
      pollinator: "Early Bees",
      description: "Sleek, cup-shaped saffron-flame petals feathered with ruby red atop broad blue-green leaves.",
      archetype: "tulip",
      outer: "#e64739",
      inner: "#ffbe42",
      center: "#2e1c1b",
      stem: "#4f7c4c",
      petals: 6,
      height: 76,
    },
    {
      id: "bearded-iris",
      name: "Bearded Iris",
      latin: "Iris germanica",
      zone: "garden",
      zoneLabel: "Heritage Garden",
      pollinator: "Bumblebees",
      description: "Ruffled royal-violet standards and velvety falls adorned with a bright tangerine beard.",
      archetype: "iris",
      outer: "#6d48b8",
      inner: "#b299eb",
      center: "#f59d2a",
      stem: "#497848",
      petals: 6,
      height: 96,
    },
    {
      id: "tropical-hibiscus",
      name: "Scarlet Hibiscus",
      latin: "Hibiscus rosa-sinensis",
      zone: "garden",
      zoneLabel: "Heritage Garden",
      pollinator: "Hummingbirds & Butterflies",
      description: "Broad, papery scarlet petals with a deep ruby throat and a long, pollen-dusted stamen column.",
      archetype: "hibiscus",
      outer: "#e8384f",
      inner: "#8f1128",
      center: "#ffd24c",
      stem: "#3f6e3b",
      petals: 5,
      height: 92,
    },
    {
      id: "morning-glory",
      name: "Morning Glory",
      latin: "Ipomoea purpurea",
      zone: "garden",
      zoneLabel: "Heritage Garden",
      pollinator: "Bumblebees & Hummingbirds",
      description: "Funnel-shaped ultramarine blossoms with a star-like ivory throat that open at first light.",
      archetype: "morning-glory",
      outer: "#4163d6",
      inner: "#ffffff",
      center: "#f7d35c",
      stem: "#467542",
      petals: 5,
      height: 80,
    },
  ];

  // --- Theme Palettes ---
  const THEMES = {
    day: {
      skyTop: "#92c4eb",
      skyBottom: "#eaf4f9",
      celestialColor: "#fff8d6",
      celestialGlow: "rgba(255, 240, 175, 0.48)",
      hillBack: "#9fc393",
      hillMid: "#7da86e",
      hillFront: "#5b8d4f",
      waterTop: "#4e8fb5",
      waterBottom: "#2f6485",
      grassColors: ["#487a3d", "#5a8f4d", "#6aa159"],
      stars: false,
      fireflies: false,
    },
    golden: {
      skyTop: "#d48166",
      skyBottom: "#fce0ad",
      celestialColor: "#ffe29a",
      celestialGlow: "rgba(255, 185, 95, 0.55)",
      hillBack: "#8d9c68",
      hillMid: "#6f844f",
      hillFront: "#4d693a",
      waterTop: "#857c8a",
      waterBottom: "#465568",
      grassColors: ["#466133", "#597741", "#6c874b"],
      stars: false,
      fireflies: false,
    },
    night: {
      skyTop: "#0c172b",
      skyBottom: "#223656",
      celestialColor: "#eef4ff",
      celestialGlow: "rgba(195, 218, 255, 0.28)",
      hillBack: "#1e3230",
      hillMid: "#162926",
      hillFront: "#101e1b",
      waterTop: "#142a40",
      waterBottom: "#0b1826",
      grassColors: ["#172c25", "#203b31", "#284639"],
      stars: true,
      fireflies: true,
    },
  };

  // --- State ---
  let currentTheme = "day";
  let selectedSpecies = "random";
  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  let cameraX = 0;
  let targetCameraX = 0;
  let isDragging = false;
  let dragStartX = 0;
  let dragStartCam = 0;
  let dragMoved = false;

  const keys = { left: false, right: false };
  const mouse = { x: -9999, y: -9999, vx: 0, active: false };
  let globalGust = 0;
  let soundEnabled = false;
  let audioCtx = null;

  const flowers = [];
  const grassBlades = [];
  const particles = [];
  const stars = [];
  const fireflies = [];
  const clouds = [];
  const trees = [];

  // --- Audio ---
  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
  function playBloomChime() {
    if (!soundEnabled) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(PENTATONIC[Math.floor(Math.random() * PENTATONIC.length)], now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.04, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.9);
    } catch {
      // Ignore audio errors
    }
  }

  // --- World Geometry Helpers ---
  function getZoneAt(wx) {
    return ZONES.find((z) => wx >= z.start && wx < z.end) || ZONES[ZONES.length - 1];
  }

  function isPondX(wx) {
    return wx > 2520 && wx < 3640;
  }

  function getHillY(wx, layer) {
    const nx = wx / 1200;
    if (layer === 0) return height * 0.52 + Math.sin(nx * 2.2 + 0.4) * (height * 0.04);
    if (layer === 1) return height * 0.61 + Math.sin(nx * 3.1 + 1.6) * (height * 0.035);
    return height * 0.70 + Math.sin(nx * 2.4 + 3.0) * (height * 0.025);
  }

  function getSpeciesById(id) {
    return FLORA_CATALOG.find((f) => f.id === id) || FLORA_CATALOG[0];
  }

  function pickSpeciesForZone(wx) {
    const zone = getZoneAt(wx);
    const pool = FLORA_CATALOG.filter((f) => f.zone === zone.id);
    if (pool.length === 0) return FLORA_CATALOG[0];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function createFlower(wx, y, speciesId = "random", animate = true) {
    const clampedWX = Math.max(24, Math.min(WORLD_WIDTH - 24, wx));
    const spec = speciesId === "random" ? pickSpeciesForZone(clampedWX) : getSpeciesById(speciesId);

    const minY = isPondX(clampedWX) && spec.aquatic ? height * 0.71 : getHillY(clampedWX, 0) + 18;
    const maxY = height - 18;
    const clampedY = Math.max(minY, Math.min(maxY, y));
    const depth = (clampedY - height * 0.52) / Math.max(1, height * 0.48);

    return {
      wx: clampedWX,
      y: clampedY,
      spec,
      stemHeight: spec.height * (0.72 + depth * 0.48) * (0.88 + Math.random() * 0.24),
      scale: (0.72 + depth * 0.5) * (0.9 + Math.random() * 0.2),
      phase: Math.random() * Math.PI * 2,
      sway: 0,
      swayVel: 0,
      bloom: animate ? 0.05 : 1,
    };
  }

  function spawnPollen(wx, y, color = "rgba(255, 245, 195, 0.85)", count = 8) {
    for (let i = 0; i < count; i++) {
      particles.push({
        wx,
        y,
        vx: (Math.random() - 0.5) * 1.4,
        vy: -0.5 - Math.random() * 1.3,
        r: 1.5 + Math.random() * 2.1,
        life: 1,
        decay: 0.012 + Math.random() * 0.012,
        color,
      });
    }
  }

  // --- Initialization ---
  function initEnvironment() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    stars.length = 0;
    for (let i = 0; i < 120; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height * 0.55,
        r: 0.7 + Math.random() * 1.4,
        twinkle: Math.random() * Math.PI * 2,
      });
    }

    clouds.length = 0;
    for (let i = 0; i < 10; i++) {
      clouds.push({
        wx: Math.random() * WORLD_WIDTH,
        y: height * (0.09 + Math.random() * 0.22),
        size: 50 + Math.random() * 60,
        speed: 0.1 + Math.random() * 0.15,
      });
    }

    fireflies.length = 0;
    for (let i = 0; i < 55; i++) {
      fireflies.push({
        wx: Math.random() * WORLD_WIDTH,
        y: height * 0.48 + Math.random() * height * 0.46,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.35,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Trees for Magnolia Grove & Woodland
    trees.length = 0;
    for (let wx = 1320; wx <= 2400; wx += 210) {
      trees.push({ wx: wx + Math.random() * 60, type: Math.random() > 0.4 ? "magnolia" : "cherry", scale: 0.85 + Math.random() * 0.35 });
    }
    for (let wx = 3760; wx <= 4800; wx += 190) {
      trees.push({ wx: wx + Math.random() * 50, type: "woodland", scale: 0.9 + Math.random() * 0.4 });
    }

    // Grass across world (skipping deep pond)
    grassBlades.length = 0;
    for (let i = 0; i < 1350; i++) {
      const wx = Math.random() * WORLD_WIDTH;
      if (isPondX(wx) && Math.random() > 0.18) continue;
      const minY = getHillY(wx, 0) + 8;
      const y = minY + Math.random() * (height - minY);
      const depth = (y - minY) / Math.max(1, height - minY);
      grassBlades.push({
        wx,
        y,
        h: 16 + depth * 28 + Math.random() * 14,
        phase: Math.random() * Math.PI * 2,
        colorIdx: Math.floor(Math.random() * 3),
        sway: 0,]
      });
    }
    grassBlades.sort((a, b) => a.y - b.y);

    if (flowers.length === 0) {
      seedWorldInitial();
    }
  }

  function seedWo]rldInitial() {
    for (const z of ZONES) {
      const count = 42;
      for (let i = 0; i < count; i++) {
        const wx = z.start + 30 + Math.random() * (z.end - z.start - 60);
        const y = height * 0.66 + Math.random() * (height * 0.30);
        flowers.push(createFlower(wx, y, "random", false));
      }
    }
    flowers.sort((a, b) => a.y - b.y);
    updateBloomCounter();
  }

  function updateBloomCounter() {
    bloomCountEl.textContent = flowers.length;
  }

  function plantFlowerAtScreen(sx, sy, speciesId = selectedSpecies) {
    const wx = cameraX + sx;
    const f = createFlower(wx, sy, speciesId, true);
    flowers.push(f);
    flowers.sort((a, b) => a.y - b.y);
    spawnPollen(f.wx, f.y - f.stemHeight * 0.65, "rgba(255, 245, 195, 0.9)", 10);
    playBloomChime();
    updateBloomCounter();
  }

  // --- Realistic Botanical Renderer (Shared by Canvas & Field Guide Cards) ---
  function renderRealisticBloom(c, spec, cx, cy, scale, swayAngle, isNight = false) {
    c.save();
    c.translate(cx, cy);
    c.rotate(swayAngle);
    c.scale(scale, scale);

    const pGrad = c.createRadialGradient(0, 0, 2, 0, 0, 20);
    pGrad.addColorStop(0, spec.inner);
    pGrad.addColorStop(1, spec.outer);

    const arch = spec.archetype;

    if (arch === "magnolia") {
      // Thick cupped saucer magnolia tepals with subtle shading
      for (let i = 0; i < 6; i++) {
        const a = (i - 2.5) * 0.42;
        c.save();
        c.rotate(a);
        const g = c.createLinearGradient(0, 4, 0, -24);
        g.addColorStop(0, spec.outer);
        g.addColorStop(0.65, spec.inner);
        g.addColorStop(1, "#ffffff");
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(0, 4);
        c.bezierCurveTo(-9, -6, -8, -22, 0, -25);
        c.bezierCurveTo(8, -22, 9, -6, 0, 4);
        c.fill();
        c.strokeStyle = "rgba(180, 95, 120, 0.25)";
        c.lineWidth = 0.7;
        c.stroke();
        c.restore();
      }
      // Conical carpel center
      c.fillStyle = spec.center;
      c.beginPath();
      c.ellipse(0, -5, 3, 6.5, 0, 0, Math.PI * 2);
      c.fill();
    } else if (arch === "star-magnolia" || arch === "cherry") {
      const count = spec.petals;
      for (let i = 0; i < count; i++) {
        c.save();
        c.rotate((i * Math.PI * 2) / count);
        c.fillStyle = pGrad;
        c.beginPath();
        if (arch === "cherry") {
          c.moveTo(0, 0);
          c.bezierCurveTo(-7, -7, -6, -16, -1.5, -15);
          c.lineTo(0, -12.5);
          c.lineTo(1.5, -15);
          c.bezierCurveTo(6, -16, 7, -7, 0, 0);
        } else {
          c.ellipse(0, -11, 2.7, 10.5, 0, 0, Math.PI * 2);
        }
        c.fill();
        c.restore();
      }
      drawStamenRing(c, spec.center, 8, 5);
    } else if (arch === "lily") {
      // 6 pointed recurved tepals + speckles + protruding anthers
      for (let i = 0; i < 6; i++) {
        c.save();
        c.rotate((i * Math.PI * 2) / 6);
        const g = c.createLinearGradient(0, 0, 0, -21);
        g.addColorStop(0, spec.inner);
        g.addColorStop(0.8, spec.outer);
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(0, 0);
        c.bezierCurveTo(-7, -7, -5, -17, 0, -22);
        c.bezierCurveTo(5, -17, 7, -7, 0, 0);
        c.fill();
        if (spec.spotted) {
          c.fillStyle = "rgba(65, 18, 22, 0.65)";
          for (let d = 0; d < 4; d++) {
            c.beginPath();
            c.arc((d % 2 === 0 ? -1.4 : 1.4), -5 - d * 2.6, 0.9, 0, Math.PI * 2);
            c.fill();
          }
        }
        c.restore();
      }
      drawStamenRing(c, spec.center, 6, 9, true);
    } else if (arch === "calla") {
      // Sculptural spathe + golden spadix
      const g = c.createLinearGradient(-10, 6, 10, -22);
      g.addColorStop(0, spec.inner);
      g.addColorStop(0.55, spec.outer);
      g.addColorStop(1, "#ffffff");
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, 6);
      c.bezierCurveTo(-14, 0, -12, -18, 2, -23);
      c.bezierCurveTo(13, -15, 11, 2, 0, 6);
      c.fill();
      c.fillStyle = spec.center;
      c.beginPath();
      c.ellipse(0, -6, 2.3, 8.5, 0.15, 0, Math.PI * 2);
      c.fill();
    } else if (arch === "lotus" || arch === "water-lily") {
      // Layered aquatic petals
      const layers = arch === "lotus" ? 2 : 2;
      for (let l = 0; l < layers; l++) {
        const count = Math.floor(spec.petals / 2) + l * 2;
        const len = arch === "lotus" ? 19 - l * 3 : 16 - l * 2.5;
        for (let i = 0; i < count; i++) {
          const a = (i * Math.PI * 2) / count + l * 0.25;
          c.save();
          c.rotate(a);
          const g = c.createLinearGradient(0, 0, 0, -len);
          g.addColorStop(0, spec.inner);
          g.addColorStop(1, spec.outer);
          c.fillStyle = g;
          c.beginPath();
          c.moveTo(0, 0);
          c.bezierCurveTo(-5, -5, -4, -len + 2, 0, -len);
          c.bezierCurveTo(4, -len + 2, 5, -5, 0, 0);
          c.fill();
          c.strokeStyle = "rgba(0,0,0,0.08)";
          c.lineWidth = 0.5;
          c.stroke();
          c.restore();
        }
      }
      drawStamenRing(c, spec.center, 10, 5);
    } else if (arch === "iris") {
      // 3 upright standards + 3 arching falls
      for (let i = 0; i < 3; i++) {
        c.save();
        c.rotate((i - 1) * 0.55);
        c.fillStyle = spec.inner;
        c.beginPath();
        c.ellipse(0, -11, 5.5, 10, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
      for (let i = 0; i < 3; i++) {
        c.save();
        c.rotate((i - 1) * 0.9 + 0.1);
        c.fillStyle = spec.outer;
        c.beginPath();
        c.ellipse(0, 6, 6, 9, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = spec.center;
        c.beginPath();
        c.ellipse(0, 4, 1.8, 4.5, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
    } else if (arch === "rose" || arch === "peony") {
      // Spiraled / ruffled multi-ring petals
      const rings = 3;
      for (let r = rings; r >= 1; r--) {
        const count = 4 + r * 2;
        const rad = r * 5.2;
        c.fillStyle = r === 1 ? spec.center : r === 2 ? spec.inner : spec.outer;
        for (let i = 0; i < count; i++) {
          const a = (i * Math.PI * 2) / count + r * 0.4;
          c.beginPath();
          c.arc(Math.cos(a) * (rad * 0.55), Math.sin(a) * (rad * 0.55), rad * 0.55, 0, Math.PI * 2);
          c.fill();
          c.strokeStyle = "rgba(0,0,0,0.09)";
          c.lineWidth = 0.6;
          c.stroke();
        }
      }
      if (arch === "peony") {
        drawStamenRing(c, spec.center, 8, 4.5);
      }
    } else if (arch === "dahlia" || arch === "sunflower" || arch === "daisy" || arch === "coneflower") {
      const count = spec.petals;
      const len = arch === "sunflower" ? 18 : arch === "dahlia" ? 17 : 15;
      for (let i = 0; i < count; i++) {
        c.save();
        c.rotate((i * Math.PI * 2) / count);
        const g = c.createLinearGradient(0, -3, 0, -len);
        g.addColorStop(0, spec.inner);
        g.addColorStop(1, spec.outer);
        c.fillStyle = g;
        c.beginPath();
        c.ellipse(0, -len * 0.62, arch === "dahlia" ? 3.5 : 2.6, len * 0.48, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
      // Textured disc
      c.fillStyle = spec.center;
      c.beginPath();
      c.arc(0, 0, arch === "sunflower" ? 7.5 : 5.5, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "rgba(255, 235, 160, 0.35)";
      for (let d = 0; d < 6; d++) {
        const a = d * 1.05;
        c.beginPath();
        c.arc(Math.cos(a) * 2.8, Math.sin(a) * 2.8, 0.9, 0, Math.PI * 2);
        c.fill();
      }
    } else if (arch === "tulip") {
      for (let i = -1; i <= 1; i++) {
        c.save();
        c.rotate(i * 0.28);
        const g = c.createLinearGradient(0, 4, 0, -20);
        g.addColorStop(0, spec.outer);
        g.addColorStop(1, spec.inner);
        c.fillStyle = g;
        c.beginPath();
        c.ellipse(0, -8, 6.5, 12, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
    } else if (arch === "lavender" || arch === "foxglove") {
      const rows = arch === "foxglove" ? 6 : 5;
      for (let r = 0; r < rows; r++) {
        const py = r * 5.2 - 14;
        c.fillStyle = r % 2 === 0 ? spec.outer : spec.inner;
        const size = arch === "foxglove" ? 4.2 : 3.2;
        c.beginPath();
        c.ellipse(-3.2, py, size, size * 0.75, -0.35, 0, Math.PI * 2);
        c.ellipse(3.2, py + 1.4, size, size * 0.75, 0.35, 0, Math.PI * 2);
        c.fill();
      }
    } else if (arch === "bell" || arch === "bleeding-heart") {
      for (let i = 0; i < 3; i++) {
        c.save();
        c.translate(-4 + i * 4, i * 5 - 6);
        c.rotate(0.2);
        c.fillStyle = i % 2 === 0 ? spec.outer : spec.inner;
        c.beginPath();
        c.moveTo(-4.5, 0);
        c.quadraticCurveTo(0, -7, 4.5, 0);
        c.lineTo(5.5, 8);
        c.lineTo(-5.5, 8);
        c.closePath();
        c.fill();
        c.restore();
      }
    } else if (arch === "hydrangea") {
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4;
        const r = Math.sqrt(i) * 4.5;
        c.fillStyle = i % 2 === 0 ? spec.outer : spec.inner;
        c.beginPath();
        c.arc(Math.cos(a) * r, Math.sin(a) * r, 4.6, 0, Math.PI * 2);
        c.fill();
      }
    } else {
      // Poppy, Cornflower, Hibiscus, Orchid, Morning Glory
      const count = spec.petals;
      for (let i = 0; i < count; i++) {
        c.save();
        c.rotate((i * Math.PI * 2) / count);
        c.fillStyle = pGrad;
        c.beginPath();
        c.arc(0, -8, arch === "poppy" || arch === "hibiscus" ? 8.2 : 6.4, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
      drawStamenRing(c, spec.center, 7, 5);
    }

    // Subtle night luminescence
    if (isNight) {
      c.fillStyle = "rgba(220, 235, 255, 0.08)";
      c.beginPath();
      c.arc(0, 0, 18, 0, Math.PI * 2);
      c.fill();
    }

    c.restore();
  }

  function drawStamenRing(c, color, count, radius, longTips = false) {
    c.strokeStyle = color;
    c.fillStyle = color;
    c.lineWidth = 1;
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI * 2) / count;
      const tx = Math.cos(a) * radius;
      const ty = Math.sin(a) * radius;
      if (longTips) {
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(tx, ty);
        c.stroke();
      }
      c.beginPath();
      c.arc(tx, ty, 1.4, 0, Math.PI * 2);
      c.fill();
    }
  }

  // --- Background & Scenery ---
  function drawSky(palette, t) {
    const grad = ctx.createLinearGradient(0, 0, 0, height * 0.74);
    grad.addColorStop(0, palette.skyTop);
    grad.addColorStop(1, palette.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    if (palette.stars) {
      for (const s of stars) {
        const alpha = 0.4 + 0.55 * Math.sin(t * 0.002 + s.twinkle);
        ctx.fillStyle = `rgba(235, 244, 255, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const cx = currentTheme === "golden" ? width * 0.78 : width * 0.84;
    const cy = currentTheme === "golden" ? height * 0.34 : height * 0.17;
    const radius = currentTheme === "golden" ? 44 : 32;
    const glow = ctx.createRadialGradient(cx, cy, radius * 0.3, cx, cy, radius * 3.4);
    glow.addColorStop(0, palette.celestialGlow);
    glow.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 3.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.celestialColor;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    if (!palette.stars) {
      ctx.fillStyle = currentTheme === "golden" ? "rgba(255, 236, 209, 0.38)" : "rgba(255, 255, 255, 0.52)";
      for (const c of clouds) {
        c.wx += c.speed;
        if (c.wx > WORLD_WIDTH + 150) c.wx = -150;
        const sx = c.wx - cameraX * 0.35;
        if (sx < -200 || sx > width + 200) continue;
        ctx.beginPath();
        ctx.arc(sx, c.y, c.size * 0.45, 0, Math.PI * 2);
        ctx.arc(sx + c.size * 0.4, c.y - c.size * 0.12, c.size * 0.52, 0, Math.PI * 2);
        ctx.arc(sx + c.size * 0.85, c.y, c.size * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawHillsAndPond(palette, t) {
    const layers = [
      { idx: 0, color: palette.hillBack },
      { idx: 1, color: palette.hillMid },
      { idx: 2, color: palette.hillFront },
    ];
    for (const layer of layers) {
      ctx.fillStyle = layer.color;
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let sx = 0; sx <= width + 24; sx += 24) {
        ctx.lineTo(sx, getHillY(cameraX + sx, layer.idx));
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();
    }

    // Trees in Grove & Woodland
    for (const tr of trees) {
      const sx = tr.wx - cameraX;
      if (sx < -160 || sx > width + 160) continue;
      const baseY = getHillY(tr.wx, 1) + 18;
      ctx.save();
      ctx.translate(sx, baseY);
      ctx.scale(tr.scale, tr.scale);
      ctx.fillStyle = currentTheme === "night" ? "#261e1c" : "#5e463a";
      ctx.fillRect(-7, -95, 14, 95);
      ctx.fillStyle =
        tr.type === "magnolia"
          ? "rgba(247, 212, 224, 0.85)"
          : tr.type === "cherry"
          ? "rgba(250, 200, 216, 0.85)"
          : currentTheme === "night"
          ? "rgba(25, 48, 36, 0.9)"
          : "rgba(64, 108, 60, 0.88)";
      ctx.beginPath();
      ctx.arc(0, -110, 48, 0, Math.PI * 2);
      ctx.arc(-36, -92, 34, 0, Math.PI * 2);
      ctx.arc(36, -92, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Lotus & Water-Lily Pond Basin (world X: 2520..3640)
    const pondStartSX = 2520 - cameraX;
    const pondEndSX = 3640 - cameraX;
    if (pondEndSX > 0 && pondStartSX < width) {
      const waterY = height * 0.69;
      const pGrad = ctx.createLinearGradient(0, waterY, 0, height);
      pGrad.addColorStop(0, palette.waterTop);
      pGrad.addColorStop(1, palette.waterBottom);
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.moveTo(pondStartSX, waterY + 14);
      ctx.quadraticCurveTo((pondStartSX + pondEndSX) / 2, waterY - 8, pondEndSX, waterY + 14);
      ctx.lineTo(pondEndSX + 40, height);
      ctx.lineTo(pondStartSX - 40, height);
      ctx.closePath();
      ctx.fill();

      // Gentle water shimmer lines
      ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 14; i++) {
        const rx = pondStartSX + 60 + ((i * 83) % 980);
        const ry = waterY + 26 + ((i * 37) % (height - waterY - 40));
        const shift = Math.sin(t * 0.002 + i) * 10;
        ctx.beginPath();
        ctx.moveTo(rx + shift, ry);
        ctx.lineTo(rx + 28 + shift, ry);
        ctx.stroke();
      }
    }
  }

  function drawWorldFlower(f, t) {
    const sx = f.wx - cameraX;
    if (sx < -60 || sx > width + 60) return;

    f.bloom += (1 - f.bloom) * 0.09;
    const windBase = Math.sin(t * 0.0018 + f.phase + f.wx * 0.005) * 5.5 + globalGust * 16;
    let targetSway = windBase;

    if (mouse.active) {
      const dx = sx - mouse.x;
      const dy = f.y - mouse.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 130) {
        const force = (1 - dist / 130) * 24;
        targetSway += (dx >= 0 ? 1 : -1) * force + mouse.vx * 0.5;
      }
    }

    f.swayVel += (targetSway - f.sway) * 0.08;
    f.swayVel *= 0.84;
    f.sway += f.swayVel;

    // Lily pad for aquatic flowers
    if (f.spec.aquatic && isPondX(f.wx)) {
      ctx.fillStyle = currentTheme === "night" ? "#1e4a34" : "#44854d";
      ctx.beginPath();
      ctx.ellipse(sx, f.y + 2, 22 * f.scale, 7 * f.scale, 0, 0.25, Math.PI * 2 - 0.15);
      ctx.lineTo(sx, f.y + 2);
      ctx.closePath();
      ctx.fill();
    }

    const tipX = sx + f.sway * f.scale;
    const tipY = f.y - f.stemHeight * f.bloom;

    // Stem
    ctx.strokeStyle = currentTheme === "night" ? "#284d37" : f.spec.stem;
    ctx.lineWidth = Math.max(1.7, 2.5 * f.scale);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(sx, f.y);
    ctx.quadraticCurveTo(sx + f.sway * 0.35, f.y - f.stemHeight * 0.55 * f.bloom, tipX, tipY);
    ctx.stroke();

    // Leaf
    if (!f.spec.aquatic) {
      ctx.fillStyle = currentTheme === "night" ? "#234632" : "#4d7d47";
      ctx.beginPath();
      const lx = sx + f.sway * 0.28;
      const ly = f.y - f.stemHeight * 0.4 * f.bloom;
      ctx.ellipse(lx + 6 * f.scale, ly, 8 * f.scale, 2.8 * f.scale, -0.45, 0, Math.PI * 2);
      ctx.fill();
    }

    renderRealisticBloom(
      ctx,
      f.spec,
      tipX,
      tipY,
      f.scale * f.bloom,
      f.sway * 0.011,
      currentTheme === "night"
    );
  }

  // --- Animation & Camera Loop ---
  function updateCamera() {
    const walkSpeed = 10;
    if (keys.left) targetCameraX -= walkSpeed;
    if (keys.right) targetCameraX += walkSpeed;

    const maxCam = Math.max(0, WORLD_WIDTH - width);
    targetCameraX = Math.max(0, Math.min(maxCam, targetCameraX));
    cameraX += (targetCameraX - cameraX) * 0.14;

    // Update HUD zone & minimap
    const centerWX = cameraX + width * 0.5;
    const zone = getZoneAt(centerWX);
    zonePillEl.textContent = zone.name;
    document.querySelectorAll(".zone-jump").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.zone === zone.id);
    });

    const viewPct = Math.min(100, (width / WORLD_WIDTH) * 100);
    const leftPct = (cameraX / WORLD_WIDTH) * 100;
    minimapViewport.style.width = `${viewPct}%`;
    minimapViewport.style.left = `${leftPct}%`;
  }

  function animate(t) {
    updateCamera();
    const palette = THEMES[currentTheme];
    globalGust *= 0.96;
    mouse.vx *= 0.85;

    drawSky(palette, t);
    drawHillsAndPond(palette, t);

    // Grass blades
    ctx.lineWidth = 1.6;
    for (const g of grassBlades) {
      const sx = g.wx - cameraX;
      if (sx < -20 || sx > width + 20) continue;
      const target = Math.sin(t * 0.0022 + g.phase + g.wx * 0.006) * 5 + globalGust * 14;
      g.sway += (target - g.sway) * 0.1;
      ctx.strokeStyle = palette.grassColors[g.colorIdx];
      ctx.beginPath();
      ctx.moveTo(sx, g.y);
      ctx.quadraticCurveTo(sx + g.sway * 0.5, g.y - g.h * 0.6, sx + g.sway, g.y - g.h);
      ctx.stroke();
    }

    // Flowers
    for (const f of flowers) {
      drawWorldFlower(f, t);
    }

    // Fireflies
    if (palette.fireflies) {
      for (const ff of fireflies) {
        ff.wx += ff.vx + Math.sin(t * 0.001 + ff.phase) * 0.3;
        ff.y += ff.vy + Math.cos(t * 0.0012 + ff.phase) * 0.25;
        const sx = ff.wx - cameraX;
        if (sx < -20 || sx > width + 20) continue;
        const alpha = 0.25 + 0.7 * (0.5 + 0.5 * Math.sin(t * 0.004 + ff.phase));
        ctx.fillStyle = `rgba(224, 247, 138, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, ff.y, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Pollen
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.wx += p.vx + globalGust * 1.4;
      p.y += p.vy;
      p.life -= p.decay;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      const sx = p.wx - cameraX;
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sx, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    requestAnimationFrame(animate);
  }

  // --- Field Guide Rendering (All 35 Species with Live Realistic Canvas Previews) ---
  function renderFieldGuide(filter = "all", query = "") {
    const q = query.trim().toLowerCase();
    const items = FLORA_CATALOG.filter((item) => {
      const matchZone = filter === "all" || item.zone === filter;
      const matchQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.latin.toLowerCase().includes(q) ||
        item.zoneLabel.toLowerCase().includes(q);
      return matchZone && matchQuery;
    });

    floraGridEl.innerHTML = items
      .map(
        (item) => `
      <article class="flora-card">
        <div class="flora-illustration ${item.aquatic ? "pond-bg" : ""}">
          <canvas class="flora-thumb" width="120" height="120" data-species-thumb="${item.id}"></canvas>
        </div>
        <div class="flora-meta">
          <span>${item.zoneLabel}</span>
        </div>
        <h3>${item.name}</h3>
        <p class="flora-latin">${item.latin}</p>
        <p class="flora-desc">${item.description}</p>
        <div class="flora-footer">
          <span class="pollinator-tag">${item.pollinator}</span>
          <button type="button" class="plant-card-btn" data-plant="${item.id}">
            + Plant
          </button>
        </div>
      </article>
    `
      )
      .join("");

    // Render each card's realistic botanical portrait
    floraGridEl.querySelectorAll("canvas[data-species-thumb]").forEach((thumb) => {
      const spec = getSpeciesById(thumb.dataset.speciesThumb);
      const tc = thumb.getContext("2d");
      tc.clearRect(0, 0, 120, 120);

      if (spec.aquatic) {
        tc.fillStyle = "#44854d";
        tc.beginPath();
        tc.ellipse(60, 96, 28, 9, 0, 0.25, Math.PI * 2 - 0.15);
        tc.lineTo(60, 96);
        tc.closePath();
        tc.fill();
      }

      // Stem
      tc.strokeStyle = spec.stem;
      tc.lineWidth = 3;
      tc.lineCap = "round";
      tc.beginPath();
      tc.moveTo(60, 108);
      tc.quadraticCurveTo(56, 78, 60, 46);
      tc.stroke();

      // Leaf
      if (!spec.aquatic) {
        tc.fillStyle = "#4d7d47";
        tc.beginPath();
        tc.ellipse(71, 80, 11, 4, -0.45, 0, Math.PI * 2);
        tc.fill();
      }

      renderRealisticBloom(tc, spec, 60, 44, 1.35, 0, false);
    });
  }

  // --- Navigation & Interaction Events ---
  function jumpToZone(zoneId) {
    const z = ZONES.find((item) => item.id === zoneId);
    if (!z) return;
    const center = (z.start + z.end) / 2 - width / 2;
    targetCameraX = Math.max(0, Math.min(WORLD_WIDTH - width, center));
  }

  canvas.addEventListener("pointerdown", (e) => {
    isDragging = true;
    dragMoved = false;
    dragStartX = e.clientX;
    dragStartCam = targetCameraX;
    canvas.classList.add("dragging");
  });

  window.addEventListener("pointermove", (e) => {
    const rect = canvas.getBoundingClientRect();
    const nx = e.clientX - rect.left;
    const ny = e.clientY - rect.top;
    mouse.vx = nx - mouse.x;
    mouse.x = nx;
    mouse.y = ny;
    mouse.active = ny >= 0 && ny <= rect.height;

    if (isDragging) {
      const dx = e.clientX - dragStartX;
      if (Math.abs(dx) > 5) dragMoved = true;
      targetCameraX = dragStartCam - dx;
    }
  });

  window.addEventListener("pointerup", () => {
    isDragging = false;
    canvas.classList.remove("dragging");
  });

  canvas.addEventListener("click", (e) => {
    if (dragMoved) return;
    const rect = canvas.getBoundingClientRect();
    plantFlowerAtScreen(e.clientX - rect.left, e.clientY - rect.top, selectedSpecies);
  });

  // Keyboard traversal
  window.addEventListener("keydown", (e) => {
    if (document.activeElement === floraSearchEl) return;
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = true;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = true;
  });

  window.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = false;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = false;
  });

  // Walk buttons
  document.getElementById("walk-left").addEventListener("click", () => {
    targetCameraX -= Math.min(480, width * 0.55);
  });
  document.getElementById("walk-right").addEventListener("click", () => {
    targetCameraX += Math.min(480, width * 0.55);
  });

  // Zone jump buttons
  document.querySelectorAll(".zone-jump").forEach((btn) => {
    btn.addEventListener("click", () => jumpToZone(btn.dataset.zone));
  });

  // Minimap scrub
  minimapTrack.addEventListener("click", (e) => {
    const rect = minimapTrack.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    targetCameraX = ratio * WORLD_WIDTH - width * 0.5;
  });

  // Time switcher
  document.querySelectorAll(".time-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".time-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentTheme = btn.dataset.time;
      document.documentElement.setAttribute("data-theme", currentTheme);
    });
  });

  // Species chips
  document.querySelectorAll(".species-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll(".species-chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      selectedSpecies = chip.dataset.species;
    });
  });

  // Scatter & Breeze
  document.getElementById("scatter-btn").addEventListener("click", () => {
    for (let i = 0; i < 14; i++) {
      const wx = cameraX + 40 + Math.random() * (width - 80);
      const y = height * 0.68 + Math.random() * (height * 0.26);
      flowers.push(createFlower(wx, y, selectedSpecies, true));
    }
    flowers.sort((a, b) => a.y - b.y);
    updateBloomCounter();
    globalGust = 0.6;
  });

  document.getElementById("gust-btn").addEventListener("click", () => {
    globalGust = 1.4;
    for (let i = 0; i < 8; i++) {
      spawnPollen(cameraX + Math.random() * width * 0.7, height * 0.65, "rgba(255, 250, 215, 0.75)", 4);
    }
  });

  // Sound toggle
  const soundBtn = document.getElementById("sound-toggle");
  soundBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    soundBtn.setAttribute("aria-pressed", String(soundEnabled));
    if (soundEnabled) playBloomChime();
  });

  // Field Guide Filters & Search
  let activeFilter = "all";
  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeFilter = btn.dataset.filter;
      renderFieldGuide(activeFilter, floraSearchEl.value);
    });
  });

  floraSearchEl.addEventListener("input", () => {
    renderFieldGuide(activeFilter, floraSearchEl.value);
  });

  // Plant from Field Guide: jump to species' native zone & bloom it
  floraGridEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".plant-card-btn");
    if (!btn) return;
    const spec = getSpeciesById(btn.dataset.plant);
    window.scrollTo({ top: 0, behavior: "smooth" });
    jumpToZone(spec.zone);
    setTimeout(() => {
      const targetX = (spec.zone === "pond" ? 3080 : (ZONES.find((z) => z.id === spec.zone).start + 500)) + (Math.random() - 0.5) * 180;
      const f = createFlower(targetX, height * (0.72 + Math.random() * 0.14), spec.id, true);
      flowers.push(f);
      flowers.sort((a, b) => a.y - b.y);
      spawnPollen(f.wx, f.y - f.stemHeight * 0.65, "rgba(255, 245, 195, 0.9)", 10);
      playBloomChime();
      updateBloomCounter();
    }, 450);
  });

  window.addEventListener("resize", initEnvironment);

  // Boot
  initEnvironment();
  renderFieldGuide("all", "");
  requestAnimationFrame(animate);
})();
