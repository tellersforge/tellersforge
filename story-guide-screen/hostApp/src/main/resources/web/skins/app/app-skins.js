/* Teller's Forge Story Guide app: the skins catalogue for the app (host and browser page).
 * Says which of each skin's own painters (skins/<skin>/*.js) paints which part of the screen,
 * the same calls the skin's preview page (skins/<skin>/index.html) makes:
 *   wall   - the whole window behind everything (then darkened as the previews do)
 *   header - the bar across the top
 *   page   - a panel (the previews' .face)
 *   hero   - a lifted section on a panel (the previews' .display, the hero card)
 *   button - one button, painted at its own size
 *   status - a 30 x 32 status lamp, on or off
 * Pages and hero cards come back with their drop shadow painted round them, PAD dp wide.
 * Made from the previews by a probe that watched which painter paints which element
 * (story-guide-screen/tools/skins/README.md). The three skins the app paints in Kotlin
 * (Tavern Table, Wildlands, Deep Hauler) are not listed here.
 */
(function (global) {
  'use strict';
  const PAD = 16;
  const SKINS = {
    "imperial": { name: "Georgian Study", era: "18th century (1700s England, Roman touches)", wall: ["TFImp.mahogany", {}], header: ["TFImp.portland", {}], page: ["TFImp.laidPaper", {}], hero: ["TFImp.morocco", {}], button: ["TFImp.spineLabel", {}], status: ["TFImp.waxSeal", {}] },
    "cabin": { name: "Captain's Cabin", era: "18th century, tropical pirates (from Georgian Study)", wall: ["TFCabin.deck", {}], header: ["TFCabin.nameBoard", {}], page: ["TFCabin.chart", {"paper": "#e8d8b0"}], hero: ["TFCabin.logCover", {}], button: ["TFCabin.seaBrass", {}], status: ["TFCabin.waxSeal", {}] },
    "trading": { name: "Trading Post", era: "18th century, colonial Boston (from Georgian Study)", wall: ["TFTrade.timberFrame", {}], header: ["TFTrade.signboard", {}], page: ["TFImp.laidPaper", {"chain": 0}], hero: ["TFImp.morocco", {"base": "#4a3020", "crease": "#36231a", "leather": {"bigCrease": 0.1, "emboss": 0.12, "feather": 1.5, "saturation": 0.75, "spotty": 0.15}}], button: ["TFImp.spineLabel", {"base": "#8a6040", "blind": true, "crease": "#5e3e26", "leather": {"bigCrease": 0.1, "emboss": 0.12, "feather": 1.5, "saturation": 0.75, "spotty": 0.15}}], status: ["TFImp.waxSeal", {}] },
    "baroque": { name: "Baroque Court", era: "18th century, Central Europe (from Georgian Study)", wall: ["TFBar.ashlar", {}], header: ["TFBar.stucco", {}], page: ["TFImp.laidPaper", {"chain": 0}], hero: ["TFBar.velvet", {}], button: ["TFBar.porcelain", {}], status: ["TFImp.waxSeal", {}] },
    "medieval": { name: "Medieval Hall", era: "Middle Ages", wall: ["TFMed.rubble", {}], header: ["TFMed.beam", {}], page: ["TFImp.laidPaper", {"chain": 0, "paper": "#e8d9b5"}], hero: ["TFMed.tapestry", {}], button: ["TFMed.ironPlate", {}], status: ["TFImp.waxSeal", {}] },
    "office": { name: "Investigator's Office", era: "1920s (cosmic horror)", wall: ["TFOffice.wallpaper", {}], header: ["TFOffice.doorGlass", {}], page: ["TFImp.laidPaper", {"chain": 0, "paper": "#ebe6d6"}], hero: ["TFOffice.folder", {}], button: ["TFOffice.typeKey", {}], status: ["TFOffice.lamp", {}] },
    "gothic": { name: "Gothic Haven", era: "Modern day (gothic horror)", wall: ["TFGoth.marble", {}], header: ["TFGoth.lacquer", {}], page: ["TFImp.laidPaper", {"chain": 0, "paper": "#ece6da"}], hero: ["TFImp.morocco", {"base": "#4e1c1e", "crease": "#3a1416", "gold": "#b8bbc0", "leather": {"bigCrease": 0.1, "emboss": 0.12, "feather": 1.5, "saturation": 0.8, "spotty": 0.15}}], button: ["TFGoth.garnet", {}], status: ["TFGoth.candle", {}] },
    "starliner": { name: "Star Liner", era: "far future (space opera, galactic empire)", wall: ["TFStar.wall", {}], header: ["TFStar.deck", {}], page: ["TFStar.panel", {}], hero: ["TFStar.display", {"glow": [255, 150, 60]}], button: ["TFStar.lit", {"color": "red", "shape": "rect"}], status: ["TFStar.lamp", {"color": "amber"}] },
    "cathedral": { name: "Cathedral Ship", era: "far future (grimdark future fantasy)", wall: ["TFCath.nave", {}], header: ["TFCath.ironBand", {}], page: ["TFCath.page", {}], hero: ["TFCath.phosphor", {}], button: ["TFCath.brassPlate", {}], status: ["TFCath.seal", {}] },
    "neon": { name: "Neon Alley", era: "near future (cyberpunk)", wall: ["TFNeon.alley", {}], header: ["TFNeon.shutter", {}], page: ["TFNeon.slab", {}], hero: ["TFNeon.holo", {}], button: ["TFNeon.keycap", {"glow": [40, 226, 255]}], status: ["TFNeon.led", {}] },
    "border": { name: "Border Town", era: "1870s frontier (Western)", wall: ["TFBorder.adobe", {}], header: ["TFBorder.falseFront", {}], page: ["TFBorder.handbill", {}], hero: ["TFBorder.chalkSlate", {}], button: ["TFBorder.saddle", {}], status: ["TFBorder.chip", {}] },
    "steam": { name: "Inventor's Workshop", era: "Victorian steampunk", wall: ["TFSteam.copperWall", {}], header: ["TFSteam.brassBand", {}], page: ["TFSteam.blueprint", {}], hero: ["TFSteam.steelPlate", {}], button: ["TFSteam.ivoryKey", {}], status: ["TFSteam.bulb", {}] },
    "manor": { name: "Gothic Manor", era: "1880s (Victorian gothic horror)", wall: ["TFManor.linenfold", {}], header: ["TFManor.cornice", {}], page: ["TFManor.mourningPaper", {}], hero: ["TFManor.mirror", {}], button: ["TFManor.jet", {}], status: ["TFManor.flame", {}] },
    "roman": { name: "Roman Villa", era: "Early Roman Empire", wall: ["TFRoman.fresco", {}], header: ["TFRoman.cornice", {}], page: ["TFRoman.papyrus", {}], hero: ["TFRoman.waxTablet", {}], button: ["TFRoman.mosaic", {}], status: ["TFRoman.coin", {}] },
    "egypt": { name: "Scribe's Hall", era: "Ancient Egypt (New Kingdom Thebes)", wall: ["TFEgypt.limestone", {}], header: ["TFEgypt.gorge", {}], page: ["TFEgypt.papyrus", {}], hero: ["TFEgypt.ebony", {}], button: ["TFEgypt.faience", {}], status: ["TFEgypt.bead", {}] },
    "wa": { name: "Tea House", era: "Edo-period Japan", wall: ["TFWa.shoji", {}], header: ["TFWa.beam", {"clearLeft": 706}], page: ["TFWa.washi", {}], hero: ["TFWa.indigo", {}], button: ["TFWa.makie", {}], status: ["TFWa.andon", {}] },
    "hold": { name: "Warlord's Hold", era: "Bronze-age barbaric fantasy", wall: ["TFHold.cyclopean", {}], header: ["TFHold.bronzeBand", {}], page: ["TFHold.rawhide", {}], hero: ["TFHold.smoked", {}], button: ["TFHold.bone", {}], status: ["TFHold.ember", {}] },
    "dune": { name: "Desert Refuge", era: "Desert-planet science fiction", wall: ["TFDune.rock", {}], header: ["TFDune.beam", {}], page: ["TFDune.cloth", {}], hero: ["TFDune.slate", {}], button: ["TFDune.tile", {}], status: ["TFDune.drop", {}] },
    "greek": { name: "Philosopher's Stoa", era: "Classical Athens", wall: ["TFGreek.ashlar", {}], header: ["TFGreek.frieze", {}], page: ["TFGreek.board", {}], hero: ["TFGreek.bronze", {}], button: ["TFGreek.glaze", {}], status: ["TFGreek.lamp", {}] },
    "verne": { name: "Deep Sea Salon", era: "Pulp sci-fi (1870s submarine)", wall: ["TFVerne.hull", {}], header: ["TFVerne.rail", {}], page: ["TFVerne.logpaper", {}], hero: ["TFVerne.viewport", {}], button: ["TFVerne.nacre", {}], status: ["TFVerne.globe", {}] },
    "persia": { name: "Garden Pavilion", era: "Safavid Persia", wall: ["TFPersia.brick", {}], header: ["TFPersia.frieze", {}], page: ["TFPersia.folio", {}], hero: ["TFPersia.carpet", {}], button: ["TFPersia.turquoise", {}], status: ["TFPersia.lantern", {}] },
    "china": { name: "Scholar's Studio", era: "Song China", wall: ["TFChina.brick", {}], header: ["TFChina.beam", {}], page: ["TFChina.silk", {}], hero: ["TFChina.inkstone", {}], button: ["TFChina.celadon", {}], status: ["TFChina.burner", {}] },
    "thai": { name: "Teak House", era: "Ayutthaya Siam", wall: ["TFThai.panels", {}], header: ["TFThai.eave", {}], page: ["TFThai.khoi", {}], hero: ["TFThai.shot", {}], button: ["TFThai.enamel", {}], status: ["TFThai.lamp", {}] },
    "india": { name: "Haveli Court", era: "Mughal-era Rajasthan", wall: ["TFIndia.sandstone", {}], header: ["TFIndia.inlay", {}], page: ["TFIndia.chintz", {}], hero: ["TFIndia.brocade", {}], button: ["TFIndia.bidri", {}], status: ["TFIndia.jewel", {}] },
    "israel": { name: "Hill Country House", era: "Iron Age Israel (everyday life only)", wall: ["TFIsrael.stone", {}], header: ["TFIsrael.olive", {}], page: ["TFIsrael.linen", {}], hero: ["TFIsrael.wool", {}], button: ["TFIsrael.slip", {}], status: ["TFIsrael.lamp", {}] },
    "iceage": { name: "Mammoth Camp", era: "Ice Age", wall: ["TFIce.cave", {}], header: ["TFIce.tusk", {}], page: ["TFIce.bark", {}], hero: ["TFIce.fur", {}], button: ["TFIce.antler", {}], status: ["TFIce.lamp", {}] },
    "jungle": { name: "Rainforest Shelter", era: "Stone-age rainforest", wall: ["TFJungle.bamboo", {}], header: ["TFJungle.thatch", {}], page: ["TFJungle.barkcloth", {}], hero: ["TFJungle.leaf", {}], button: ["TFJungle.river", {}], status: ["TFJungle.ember", {}] },
    "coast": { name: "Shell Beach Camp", era: "Stone-age tropical coast", wall: ["TFCoast.lava", {}], header: ["TFCoast.driftwood", {}], page: ["TFCoast.pandanus", {}], hero: ["TFCoast.mat", {}], button: ["TFCoast.coconut", {}], status: ["TFCoast.shell", {}] },
    "sands": { name: "Ochre Cliff Camp", era: "Stone-age desert", wall: ["TFSands.cliff", {}], header: ["TFSands.acacia", {}], page: ["TFSands.hide", {}], hero: ["TFSands.ochre", {}], button: ["TFSands.eggshell", {}], status: ["TFSands.ember", {}] },
    "arctic": { name: "Snow House", era: "Stone-age far north", wall: ["TFArctic.snow", {}], header: ["TFArctic.whalebone", {}], page: ["TFArctic.sealskin", {}], hero: ["TFArctic.sealfur", {}], button: ["TFArctic.soapstone", {}], status: ["TFArctic.lamp", {}] },
    "victorian": { name: "Victorian Parlour", era: "Genteel Victorian front parlour of the 1870s (not gothic)", wall: ["TFVictorian.wall", {}], header: ["TFVictorian.header", {}], page: ["TFVictorian.page", {}], hero: ["TFVictorian.hero", {}], button: ["TFVictorian.button", {}], status: ["TFVictorian.status", {}] },
    "florence": { name: "Florentine Studio", era: "Scholar-merchant's studio in a Florentine palazzo, about 1480", wall: ["TFFlorence.wall", {}], header: ["TFFlorence.header", {}], page: ["TFFlorence.page", {}], hero: ["TFFlorence.hero", {}], button: ["TFFlorence.button", {}], status: ["TFFlorence.status", {}] },
    "antwerp": { name: "Counting House", era: "Merchant's counting house in Antwerp, about 1530", wall: ["TFAntwerp.wall", {}], header: ["TFAntwerp.header", {}], page: ["TFAntwerp.page", {}], hero: ["TFAntwerp.hero", {}], button: ["TFAntwerp.button", {}], status: ["TFAntwerp.status", {}] },
    "baghdad": { name: "House of Learning", era: "Scholar's room in Abbasid Baghdad, about 830", wall: ["TFBaghdad.wall", {}], header: ["TFBaghdad.header", {}], page: ["TFBaghdad.page", {}], hero: ["TFBaghdad.hero", {}], button: ["TFBaghdad.button", {}], status: ["TFBaghdad.status", {}] },
    "sahel": { name: "Salt Road House", era: "Trading house on the Saharan salt and gold road, about 1340", wall: ["TFSahel.wall", {}], header: ["TFSahel.header", {}], page: ["TFSahel.page", {}], hero: ["TFSahel.hero", {}], button: ["TFSahel.button", {}], status: ["TFSahel.status", {}] },
    "zimbabwe": { name: "Stone Enclosure", era: "Royal stone enclosure in southern Africa, about 1350", wall: ["TFZimbabwe.wall", {}], header: ["TFZimbabwe.header", {}], page: ["TFZimbabwe.page", {}], hero: ["TFZimbabwe.hero", {}], button: ["TFZimbabwe.button", {}], status: ["TFZimbabwe.status", {}] },
    "maya": { name: "Jungle Palace", era: "Palace court in a Classic Maya city, about 750", wall: ["TFMaya.wall", {}], header: ["TFMaya.header", {}], page: ["TFMaya.page", {}], hero: ["TFMaya.hero", {}], button: ["TFMaya.button", {}], status: ["TFMaya.status", {}] },
    "inca": { name: "Mountain Hall", era: "Hall in an Andean mountain capital, about 1500", wall: ["TFInca.wall", {}], header: ["TFInca.header", {}], page: ["TFInca.page", {}], hero: ["TFInca.hero", {}], button: ["TFInca.button", {}], status: ["TFInca.status", {}] },
    "cliff": { name: "Cliff Dwelling", era: "Room in a canyon-wall cliff village, about 1250", wall: ["TFCliff.wall", {}], header: ["TFCliff.header", {}], page: ["TFCliff.page", {}], hero: ["TFCliff.hero", {}], button: ["TFCliff.button", {}], status: ["TFCliff.status", {}] },
    "cedar": { name: "Cedar Plank House", era: "Cedar plank big-house on the Pacific Northwest coast", wall: ["TFCedar.wall", {}], header: ["TFCedar.header", {}], page: ["TFCedar.page", {}], hero: ["TFCedar.hero", {}], button: ["TFCedar.button", {}], status: ["TFCedar.status", {}] },
    "longhouse": { name: "Woodland Longhouse", era: "Bark longhouse of the Eastern Woodlands", wall: ["TFLonghouse.wall", {}], header: ["TFLonghouse.header", {}], page: ["TFLonghouse.page", {}], hero: ["TFLonghouse.hero", {}], button: ["TFLonghouse.button", {}], status: ["TFLonghouse.status", {}] },
    "castle": { name: "Mountain Castle", era: "Guest chamber in a lonely mountain castle, about 1890", wall: ["TFCastle.wall", {}], header: ["TFCastle.header", {}], page: ["TFCastle.page", {}], hero: ["TFCastle.hero", {}], button: ["TFCastle.button", {}], status: ["TFCastle.status", {}] },
    "lab": { name: "Galvanic Laboratory", era: "Tower laboratory of an obsessed electrical experimenter", wall: ["TFLab.wall", {}], header: ["TFLab.header", {}], page: ["TFLab.page", {}], hero: ["TFLab.hero", {}], button: ["TFLab.button", {}], status: ["TFLab.status", {}] },
    "wonder": { name: "Topsy-Turvy Parlour", era: "Dreamlike Victorian parlour where nothing sits quite straight", wall: ["TFWonder.wall", {}], header: ["TFWonder.header", {}], page: ["TFWonder.page", {}], hero: ["TFWonder.hero", {}], button: ["TFWonder.button", {}], status: ["TFWonder.status", {}] },
    "bunker": { name: "Resistance Bunker", era: "Buried command bunker of the human resistance", wall: ["TFBunker.wall", {}], header: ["TFBunker.header", {}], page: ["TFBunker.page", {}], hero: ["TFBunker.hero", {}], button: ["TFBunker.button", {}], status: ["TFBunker.status", {}] },
    "diner": { name: "Rocket Diner", era: "Retro atomic-age diner on a far-future space lane", wall: ["TFDiner.wall", {}], header: ["TFDiner.header", {}], page: ["TFDiner.page", {}], hero: ["TFDiner.hero", {}], button: ["TFDiner.button", {}], status: ["TFDiner.status", {}] },
    "forge": { name: "Underworld Forge", era: "Forge hall deep in a dark lord's underworld", wall: ["TFForge.wall", {}], header: ["TFForge.header", {}], page: ["TFForge.page", {}], hero: ["TFForge.hero", {}], button: ["TFForge.button", {}], status: ["TFForge.status", {}] },
    "camp": { name: "Lakeside Camp Cabin", era: "Counsellors' cabin at a lakeside summer camp, the night things go wrong", wall: ["TFCamp.wall", {}], header: ["TFCamp.header", {}], page: ["TFCamp.page", {}], hero: ["TFCamp.hero", {}], button: ["TFCamp.button", {}], status: ["TFCamp.status", {}] },
    "loft": { name: "City Loft", era: "Converted warehouse loft in a big modern city", wall: ["TFLoft.wall", {}], header: ["TFLoft.header", {}], page: ["TFLoft.page", {}], hero: ["TFLoft.hero", {}], button: ["TFLoft.button", {}], status: ["TFLoft.status", {}] },
    "tech": { name: "Research Lab", era: "Clean near-future research lab", wall: ["TFTech.wall", {}], header: ["TFTech.header", {}], page: ["TFTech.page", {}], hero: ["TFTech.hero", {}], button: ["TFTech.button", {}], status: ["TFTech.status", {}] },
    "farm": { name: "Farmhouse Kitchen", era: "Modern country farmhouse kitchen", wall: ["TFFarm.wall", {}], header: ["TFFarm.header", {}], page: ["TFFarm.page", {}], hero: ["TFFarm.hero", {}], button: ["TFFarm.button", {}], status: ["TFFarm.status", {}] },
    "subway": { name: "Subway Station", era: "Old city subway station", wall: ["TFSubway.wall", {}], header: ["TFSubway.header", {}], page: ["TFSubway.page", {}], hero: ["TFSubway.hero", {}], button: ["TFSubway.button", {}], status: ["TFSubway.status", {}] },
  };

  // Things the previews add beyond one painter per part.
  const DECKLE = { imperial: 'TFImp', baroque: 'TFImp', cabin: 'TFCabin', medieval: 'TFImp', trading: 'TFImp' };
  const STAIN = { cabin: 0.33 };
  const ROPE = { cabin: true };
  // Decor: most skins have a TF<Name>Decor object for TFDecor.dress; four carry their own.
  const DECOR = {"antwerp": "TFAntwerpDecor", "arctic": "TFArcticDecor", "baghdad": "TFBaghdadDecor", "baroque": "TFBaroqueDecor", "border": "TFBorderDecor", "bunker": "TFBunkerDecor", "cabin": "TFCabinDecor", "camp": "TFCampDecor", "castle": "TFCastleDecor", "cathedral": "TFCathDecor", "cedar": "TFCedarDecor", "china": "TFChinaDecor", "cliff": "TFCliffDecor", "coast": "TFCoastDecor", "diner": "TFDinerDecor", "dune": "TFDuneDecor", "farm": "TFFarmDecor", "florence": "TFFlorenceDecor", "forge": "TFForgeDecor", "gothic": "TFGothicDecor", "greek": "TFGreekDecor", "iceage": "TFIceDecor", "imperial": "TFGeorgianDecor", "inca": "TFIncaDecor", "india": "TFIndiaDecor", "israel": "TFIsraelDecor", "jungle": "TFJungleDecor", "lab": "TFLabDecor", "loft": "TFLoftDecor", "longhouse": "TFLonghouseDecor", "manor": "TFManorDecor", "maya": "TFMayaDecor", "medieval": "TFMedievalDecor", "office": "TFOfficeDecor", "persia": "TFPersiaDecor", "roman": "TFRomanDecor", "sahel": "TFSahelDecor", "sands": "TFSandsDecor", "subway": "TFSubwayDecor", "tech": "TFTechDecor", "thai": "TFThaiDecor", "trading": "TFTradingDecor", "verne": "TFVerneDecor", "victorian": "TFVictorianDecor", "wonder": "TFWonderDecor", "zimbabwe": "TFZimbabweDecor"};
  const OWN_DECOR = {
    egypt: ['TFEgypt', 'beads', ['pen', 'kohl', 'mirror', 'comb']],
    hold: ['TFHold', 'knuckles', ['needle']],
    wa: ['TFWa', 'petals', ['brush', 'inkstick']],
    steam: ['TFSteam', 'cogs', ['screwdriver', 'wrench', 'tweezers']],
  };

  const get = path => path.split('.').reduce((o, k) => o && o[k], global);
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const mulberry32 = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  function call(id, role, W, H, seed, opt) {
    const d = SKINS[id]; if (!d || !d[role]) return null;
    const fn = get(d[role][0]); if (typeof fn !== 'function') return null;
    const base = d[role][0].split('.')[0];
    return fn.call(get(base), W, H, seed, Object.assign({}, d[role][1], opt));
  }

  // CSS "polygon(x y, ...)" with %, px and calc(100% - Npx), as the previews' deckle edges use, as a path on g.
  function polygon(g, css, W, H, sc) {
    const body = css.replace(/^polygon\(/, '').replace(/\)$/, '');
    const len = (t, full) => { t = t.trim(); let m;
      if ((m = /^calc\(100% - ([\d.]+)px\)$/.exec(t))) return full - parseFloat(m[1]) * sc;
      if (t.endsWith('%')) return parseFloat(t) / 100 * full; return parseFloat(t) * sc; };
    const pts = []; let depth = 0, cur = '';
    for (const ch of body) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && depth === 0) { pts.push(cur); cur = ''; } else cur += ch; }
    if (cur) pts.push(cur);
    g.beginPath();
    pts.forEach((p, i) => { const parts = p.trim().match(/calc\([^)]*\)|\S+/g); const x = len(parts[0], W), y = len(parts[1], H); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    g.closePath();
  }

  // A sheet with its drop shadow (the previews' .plate filter: two drop shadows).
  function withShadow(tex, sc, shadows) {
    const p = Math.round(PAD * sc), out = mk(tex.width + 2 * p, tex.height + 2 * p), g = out.getContext('2d');
    for (const [dy, blur, a] of shadows) { g.save(); g.shadowColor = `rgba(0,0,0,${a})`; g.shadowBlur = blur * sc; g.shadowOffsetY = dy * sc; g.drawImage(tex, p, p); g.restore(); }
    g.drawImage(tex, p, p);
    return out;
  }

  function paint(id, role, W, H, seed, sc, extra) {
    extra = extra || {};
    if (role === 'wall') {
      const desk = call(id, 'wall', W, H, seed, { scale: sc }); if (!desk) return null;
      const out = mk(W, H), g = out.getContext('2d');
      g.drawImage(desk, 0, 0, W, H);
      g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, 0, W, H);
      // radial-gradient(ellipse at 50% 40%, rgba(0,0,0,.05), rgba(0,0,0,.3)) (farthest corner)
      const cx = W * 0.5, cy = H * 0.4, rx = Math.SQRT2 * Math.max(cx, W - cx), ry = Math.SQRT2 * Math.max(cy, H - cy);
      g.save(); g.translate(cx, cy); g.scale(rx, ry); const rg = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      rg.addColorStop(0, 'rgba(0,0,0,.05)'); rg.addColorStop(1, 'rgba(0,0,0,.3)'); g.fillStyle = rg; g.fillRect(-1, -1, 2, 2); g.restore();
      if (desk.glow) g.drawImage(desk.glow, 0, 0, W, H);
      return out;
    }
    if (role === 'header') {
      const o = { scale: sc }; if (extra.clearLeft != null) o.clearLeft = extra.clearLeft;
      const bar = call(id, 'header', W, H, seed, o); if (!bar) return null;
      if (ROPE[id] && global.TFCabin) {
        // the Captain's Cabin's tarred rope along the board's lower edge
        const rh = Math.round(14 * sc), out = mk(W, H), g = out.getContext('2d');
        g.drawImage(bar, 0, 0); g.drawImage(global.TFCabin.rope(W, rh, seed + 5, { scale: sc }), 0, H - rh);
        return out;
      }
      return bar;
    }
    if (role === 'page') {
      let tex = call(id, 'page', W, H, seed, { scale: sc }); if (!tex) return null;
      if (DECKLE[id] || STAIN[id]) {
        const out = mk(W, H), g = out.getContext('2d');
        if (DECKLE[id]) { polygon(g, get(DECKLE[id]).deckle(seed * 13 + 1), W, H, sc); g.clip(); }
        g.drawImage(tex, 0, 0);
        const r = mulberry32(seed * 41 + 977);
        if (STAIN[id] && r() < STAIN[id]) {
          const type = ['water', 'ink', 'blood'][r() * 3 | 0], size = Math.round((130 + r() * 120) * (type === 'water' ? 1 : 1.6));
          const st = global.TFTex.stain(type, size, seed * 13, sc);
          g.save(); g.translate(r() * W, r() * H); g.rotate(r() * Math.PI * 2); g.drawImage(st, -size * sc / 2, -size * sc / 2, size * sc, size * sc); g.restore();
        }
        tex = out;
      }
      return withShadow(tex, sc, [[1, 1, 0.45], [7, 10, 0.45]]);
    }
    if (role === 'hero') {
      const tex = call(id, 'hero', W, H, seed, { scale: sc }); if (!tex) return null;
      return withShadow(tex, sc, [[3, 5, 0.45]]);
    }
    if (role === 'button') {
      const o = { scale: sc, textW: extra.textW == null ? W / sc * 0.6 : extra.textW };
      const d = SKINS[id];
      if (id === 'starliner') { const looks = [['white', 'rect'], ['red', 'rect'], ['blue', 'rect'], ['white', 'rect']] /* the preview's round caps carry their label beside them; the app's buttons hold their text, so rectangles only */, k = looks[Math.abs(seed) % looks.length]; o.color = k[0]; o.shape = k[1]; }
      if (id === 'neon') o.glow = Math.abs(seed) % 2 ? [255, 56, 170] : [40, 226, 255];
      return call(id, 'button', W, H, seed, o);
    }
    if (role === 'status') return call(id, 'status', 30, 32, seed, { scale: sc, on: !!extra.on });
    return null;
  }

  function decorOpt(id) {
    const own = OWN_DECOR[id];
    if (own) { const S = global[own[0]]; if (!S || !S.ITEMS) return null; return { items: S.ITEMS, strew: S.strew, repeat: own[1], repeatN: [3, 5], rare: own[2], edge: 26 }; }
    const k = DECOR[id]; return k && global[k] && global[k].items ? global[k] : null;
  }

  /**
   * Small things lying on one page, on a clear canvas the size of the page (the rules of lib/decor.js:
   * each kind once, one small kind repeated, tools a quarter of the time, never on text, never crowded).
   * free = { g: cell size in dp, nx, ny, occ: '0'/'1' per cell, row by row (1 = text or a button there),
   * page: this page's number, pages: how many pages share the list }.
   */
  function decor(id, W, H, seed, sc, free) {
    if (id === 'starliner') return deadControls(W, H, seed, sc, free);
    const opt = decorOpt(id); if (!opt) return null;
    const cw = W / sc, ch = H / sc; if (cw < 60 || ch < 60) return null;
    const G = free.g || 6, nx = free.nx, ny = free.ny, occ = new Uint8Array(nx * ny);
    for (let i = 0; i < occ.length; i++) occ[i] = free.occ.charCodeAt(i) === 49 ? 1 : 0;
    const mark = (x0, y0, x1, y1, pad) => { for (let y = Math.max(0, Math.floor((y0 - pad) / G)); y < Math.min(ny, Math.ceil((y1 + pad) / G)); y++) for (let x = Math.max(0, Math.floor((x0 - pad) / G)); x < Math.min(nx, Math.ceil((x1 + pad) / G)); x++) occ[y * nx + x] = 1; };
    // text and buttons get 10 dp of clear space round them, the page edges their margin
    const busy = occ.slice(); for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) if (busy[y * nx + x]) mark(x * G, y * G, (x + 1) * G, (y + 1) * G, 10);
    const edge = opt.edge || 22; mark(0, 0, cw, edge, 0); mark(0, ch - edge, cw, ch, 0); mark(0, 0, edge, ch, 0); mark(cw - edge, 0, cw, ch, 0);
    const free_ = (x0, y0, x1, y1) => { for (let y = Math.floor(y0 / G); y <= Math.floor(y1 / G); y++) for (let x = Math.floor(x0 / G); x <= Math.floor(x1 / G); x++) { if (x < 0 || y < 0 || x >= nx || y >= ny || occ[y * nx + x]) return false; } return true; };
    // one list for the whole screen (same seed on every page), shared out page by page
    const r = mulberry32(seed * 13 + 977), ITEMS = opt.items, rare = opt.rare || [];
    let list = Object.keys(ITEMS).filter(k => k !== opt.repeat && (!rare.includes(k) || r() < 0.25));
    for (let k = list.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [list[k], list[j]] = [list[j], list[k]]; }
    if (opt.repeat && ITEMS[opt.repeat]) { const [a, b] = opt.repeatN || [4, 6], n = a + Math.floor(r() * (b - a + 1)); for (let k = 0; k < n; k++) list.splice(Math.floor(r() * (list.length + 1)), 0, opt.repeat); }
    const pages = Math.max(1, free.pages || 1), me = ((free.page || 0) % pages + pages) % pages;
    list = list.filter((_, i) => i % pages === me);
    const pr = mulberry32(seed * 31 + me * 7919 + 17), cap = Math.max(1, Math.floor(cw * ch / (opt.areaPer || 110000))), placed = [];
    for (const kind of list) {
      if (placed.length >= cap) break;
      const it = ITEMS[kind];
      for (let t = 0; t < 160; t++) {
        const ang = (pr() - 0.5) * 0.9, bw = Math.abs(Math.cos(ang)) * it.L + Math.abs(Math.sin(ang)) * it.T, bh = Math.abs(Math.sin(ang)) * it.L + Math.abs(Math.cos(ang)) * it.T;
        if (bw > cw || bh > ch) break;
        const x = bw / 2 + pr() * (cw - bw), y = bh / 2 + pr() * (ch - bh);
        if (free_(x - bw / 2, y - bh / 2, x + bw / 2, y + bh / 2)) { placed.push({ kind, x, y, ang }); mark(x - bw / 2, y - bh / 2, x + bw / 2, y + bh / 2, opt.gap == null ? 70 : opt.gap); break; }
      }
    }
    if (!placed.length) return null;
    const c = mk(W, H), g = c.getContext('2d'); g.__sc = sc;
    const prev = global.devicePixelRatio; global.devicePixelRatio = sc;
    try { for (const q of placed) { g.save(); g.scale(sc, sc); g.translate(q.x, q.y); g.rotate(q.ang); opt.strew(g, q.kind, pr); g.restore(); } }
    finally { global.devicePixelRatio = prev; }
    return c;
  }

  /**
   * Star Liner's decor is its dead controls (Danny: lamp banks, toggles, a lever, knobs and jewels that do
   * nothing, as in its preview's .grp.deco strips): one strip, 96 dp tall, across the widest empty band of the
   * page, framed like the preview's groups. The preview's blinking lamps stay unlit here.
   */
  function deadControls(W, H, seed, sc, free) {
    const S = global.TFStar; if (!S || !S.deco) return null;
    const G = free.g || 6, nx = free.nx, ny = free.ny, cw = W / sc, ch = H / sc, edge = 22, need = 96 + 2 * 8;
    const x0 = Math.floor(edge / G), x1 = Math.min(nx, Math.ceil((cw - edge) / G));
    let best = null, run = 0;
    for (let y = Math.ceil(edge / G); y < Math.min(ny, Math.floor((ch - edge) / G)); y++) {
      let empty = true;
      for (let x = x0; x < x1 && empty; x++) if (free.occ.charCodeAt(y * nx + x) === 49) empty = false;
      run = empty ? run + 1 : 0;
      if (run * G >= need && (!best || run > best.run)) best = { run, end: y };
    }
    if (!best || cw - 2 * edge < 200) return null;
    const top = (best.end - best.run + 1) * G, mid = top + best.run * G / 2, sw = cw - 2 * edge, y = mid - 48;
    const c = mk(W, H), g = c.getContext('2d');
    const strip = S.deco(Math.round(sw * sc), Math.round(96 * sc), seed * 53 + ((free.page || 0) * 17), { scale: sc });
    const ox = Math.round(edge * sc), oy = Math.round(y * sc);
    g.drawImage(strip, ox, oy);
    // the blinking lamps: each lamp's lit look side by side on a second canvas (c.lit, never overlapping, so
    // lighting one lamp never lights a slice of its neighbour), and where each goes and how fast it blinks
    // (c.blinkList: sx, sy in c.lit; x, y on the page; w, h; in screen pixels)
    const bl = strip.blinks || [];
    if (bl.length) {
      const lit = mk(bl.reduce((a, b) => a + b.c.width + 2, 0), Math.max(...bl.map(b => b.c.height))), lg = lit.getContext('2d');
      let sx = 0;
      c.blinkList = bl.map(b => {
        const w = b.c.width, h = b.c.height, at = sx;
        lg.drawImage(b.c, at, 0); sx += w + 2;
        return { sx: at, sy: 0, x: ox + Math.round(b.x * sc), y: oy + Math.round(b.y * sc), w, h, period: b.period, duty: b.duty, phase: b.phase };
      });
      c.lit = lit;
    }
    // the group's thin printed outline (Danny's rule: sub-sections of a panel are framed in)
    g.strokeStyle = 'rgba(225,228,232,.82)'; g.lineWidth = 1.5 * sc;
    g.strokeRect(Math.round(edge * sc), Math.round(y * sc), Math.round(sw * sc), Math.round(96 * sc));
    return c;
  }

  function catalogue() { return Object.keys(SKINS).map(id => ({ id, name: SKINS[id].name, era: SKINS[id].era, decor: id === 'starliner' || !!decorOpt(id) })); }

  global.TFApp = { paint, decor, catalogue, PAD, SKINS };
})(globalThis);
