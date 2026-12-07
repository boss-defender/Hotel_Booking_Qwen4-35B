/* ==========================================================================
   AURELIA — data layer
   Curated collection + generated-but-deterministic room inventory.
   ========================================================================== */
(function () {
  "use strict";

  /* ---- deterministic RNG so inventory is stable between page loads ---- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---- room type catalogue -------------------------------------------- */
  const ROOM_TYPES = {
    classic:  { name: "Deluxe Queen",     size: "32 m²", bed: "1 queen bed",     view: "Courtyard",   sleeps: 2, mult: 1.00, img: "rooms/room-lounge.svg" },
    superior: { name: "Superior King",    size: "41 m²", bed: "1 king bed",      view: "City",        sleeps: 2, mult: 1.32, img: "rooms/room-terrace.svg" },
    attic:    { name: "Attic Loft",       size: "47 m²", bed: "1 king bed",      view: "Skylight",    sleeps: 2, mult: 1.55, img: "rooms/room-loft.svg" },
    junior:   { name: "Junior Suite",     size: "58 m²", bed: "1 king + daybed", view: "Corner",      sleeps: 3, mult: 1.95, img: "rooms/room-suite.svg" },
    signature:{ name: "Signature Suite",  size: "86 m²", bed: "1 king + lounge", view: "Panoramic",   sleeps: 4, mult: 2.85, img: "rooms/room-suite.svg" },
    spa:      { name: "Spa Residence",    size: "74 m²", bed: "1 king bed",      view: "Private garden", sleeps: 2, mult: 2.40, img: "rooms/room-spa.svg" },
    villa:    { name: "Beach Villa",      size: "140 m²", bed: "2 king beds",    view: "Private deck", sleeps: 6, mult: 4.10, img: "rooms/room-lagoon.svg" },
    alpine:   { name: "Alpine Chalet",    size: "68 m²", bed: "1 king + bunk",   view: "Mountain",    sleeps: 4, mult: 2.20, img: "rooms/room-alpine.svg" },
  };

  const AMENITIES = [
    "Free Wi-Fi", "Breakfast included", "Pool", "Spa", "Restaurant", "Bar",
    "Pet friendly", "Air conditioning", "Gym", "Parking", "Beach access",
    "Free cancellation", "Airport transfer", "Rooftop terrace", "Fireplace",
  ];

  /* ---- the collection ------------------------------------------------- */
  const HOTELS = [
    {
      id: "maree", name: "Marée Noire", city: "Cassis", country: "France", region: "Riviera",
      blurb: "A saltwater villa on the Calanques, where the light arrives late and stays late.",
      story: "Twelve rooms inside a 19th-century sea captain's house, restored with the original teak shutters and a kitchen garden that feeds the table.",
      img: "stays/stay-01.svg", palette: "dusk",
      rating: 4.9, reviews: 214, stars: 5, price: 640, tags: ["Beach", "Design", "Adults preferred"],
      amenities: ["Free Wi-Fi", "Breakfast included", "Restaurant", "Bar", "Beach access", "Free cancellation"],
      rooms: ["classic", "superior", "junior", "signature"],
      experiences: ["exp-sail", "exp-vine"],
    },
    {
      id: "tamu", name: "Villa Tamu", city: "Bora Bora", country: "French Polynesia", region: "Pacific",
      blurb: "Nine overwater villas on a private motu, each with its own reef ladder.",
      story: "Built from reclaimed driftwood and coral stone by a Tahitian collective; every villa faces the lagoon at low tide.",
      img: "stays/stay-02.svg", palette: "lagoon",
      rating: 4.8, reviews: 168, stars: 5, price: 1180, tags: ["Overwater", "Reef", "Honeymoon"],
      amenities: ["Free Wi-Fi", "Breakfast included", "Pool", "Spa", "Beach access", "Airport transfer"],
      rooms: ["villa", "superior", "spa"],
      experiences: ["exp-reef", "exp-sail"],
    },
    {
      id: "kaminoyama", name: "Kaminoyama", city: "Hakone", country: "Japan", region: "Kantō",
      blurb: "A cedar onsen lodge in the mist line, twenty minutes from Mount Fuji.",
      story: "Seventy years of hot spring tradition, three mineral pools, and a kaiseki counter that seats eight.",
      img: "stays/stay-03.svg", palette: "dawn",
      rating: 4.9, reviews: 302, stars: 5, price: 780, tags: ["Onsen", "Mountain", "Quiet"],
      amenities: ["Free Wi-Fi", "Breakfast included", "Spa", "Restaurant", "Fireplace", "Free cancellation"],
      rooms: ["classic", "attic", "alpine", "signature"],
      experiences: ["exp-onsen", "exp-forest"],
    },
    {
      id: "gildedquay", name: "The Gilded Quay", city: "London", country: "United Kingdom", region: "Europe",
      blurb: "A riverside townhouse above the ferry path, five floors of black-and-brass.",
      story: "A former shipping merchant's house, now a members' club with a vinyl room and a raw bar until 1am.",
      img: "stays/stay-04.svg", palette: "night",
      rating: 4.7, reviews: 421, stars: 5, price: 520, tags: ["City", "Nightlife", "Design"],
      amenities: ["Free Wi-Fi", "Restaurant", "Bar", "Gym", "Airport transfer", "Free cancellation"],
      rooms: ["classic", "superior", "attic", "signature"],
      experiences: ["exp-city"],
    },
    {
      id: "selva", name: "Selva Verde", city: "Monteverde", country: "Costa Rica", region: "Cloud forest",
      blurb: "Cloud forest lodge with a canopy walk, zip lines and 400 bird species.",
      story: "A working conservation reserve — 12% of every booking funds the oxcutter corridor next door.",
      img: "stays/stay-05.svg", palette: "jade",
      rating: 4.8, reviews: 187, stars: 4, price: 410, tags: ["Eco", "Wildlife", "Adventure"],
      amenities: ["Free Wi-Fi", "Breakfast included", "Restaurant", "Parking", "Free cancellation"],
      rooms: ["classic", "attic", "alpine"],
      experiences: ["exp-forest", "exp-heli"],
    },
    {
      id: "darnaima", name: "Dar Naïma", city: "Marrakesh", country: "Morocco", region: "Atlas",
      blurb: "A riwess courtyard, a hand-carved plaster ceiling, and the Atlas at dusk.",
      story: "Eleven rooms around a orange-tree courtyard, with a hammam and a rooftop that catches the last light.",
      img: "stays/stay-06.svg", palette: "amber",
      rating: 4.6, reviews: 143, stars: 4, price: 290, tags: ["Riad", "Desert", "Spa"],
      amenities: ["Free Wi-Fi", "Breakfast included", "Pool", "Spa", "Parking", "Free cancellation"],
      rooms: ["classic", "superior", "signature"],
      experiences: ["exp-dune", "exp-vine"],
    },
    {
      id: "fjelllys", name: "Fjelllys", city: "Lofoten", country: "Norway", region: "Arctic",
      blurb: "A rorbu cabin line on the water, under the aurora from September to April.",
      story: "Six red cabins on stilts above the fjord, with a sauna that faces the water and a guide who reads the sky.",
      img: "stays/stay-07.svg", palette: "tundra",
      rating: 4.9, reviews: 96, stars: 5, price: 690, tags: ["Aurora", "Cabins", "Remote"],
      amenities: ["Free Wi-Fi", "Breakfast included", "Sauna", "Parking", "Free cancellation"],
      rooms: ["alpine", "classic", "signature"],
      experiences: ["exp-heli", "exp-onsen"],
    },
    {
      id: "cieloalto", name: "Cielo Alto", city: "Mexico City", country: "Mexico", region: "Roma Norte",
      blurb: "A rooftop maison in Roma Norte with a mezcal bar and a 24-hour kitchen.",
      story: "A 1930s paloteño, rebuilt as eight rooms and a roof deck that looks straight at the volcanoes.",
      img: "stays/stay-08.svg", palette: "ember",
      rating: 4.5, reviews: 268, stars: 4, price: 240, tags: ["City", "Food", "Rooftop"],
      amenities: ["Free Wi-Fi", "Breakfast included", "Bar", "Rooftop terrace", "Airport transfer"],
      rooms: ["classic", "superior", "attic"],
      experiences: ["exp-city", "exp-vine"],
    },
    {
      id: "casamarea", name: "Casa Marea", city: "Tulum", country: "Mexico", region: "Riviera Maya",
      blurb: "Barefoot luxury on the beach, with a cenote swim club and raw bar.",
      story: "Nine cabanas and a main house, all oriented to the sunrise over the Caribbean.",
      img: "stays/stay-09.svg", palette: "dusk",
      rating: 4.7, reviews: 231, stars: 5, price: 860, tags: ["Beach", "Adults preferred", "Spa"],
      amenities: ["Free Wi-Fi", "Breakfast included", "Pool", "Spa", "Beach access", "Restaurant"],
      rooms: ["villa", "superior", "signature", "spa"],
      experiences: ["exp-reef", "exp-sail"],
    },
    {
      id: "isladorada", name: "Isla Dorada", city: "Cartagena", country: "Colombia", region: "Caribbean",
      blurb: "A walled-city townhouse with a courtyard pool and a salsa night on Thursdays.",
      story: "Balloon ceilings, bougainvillea and a rooftop that turns into a cigar lounge after 10pm.",
      img: "stays/stay-10.svg", palette: "jade",
      rating: 4.6, reviews: 158, stars: 4, price: 330, tags: ["City", "History", "Food"],
      amenities: ["Free Wi-Fi", "Breakfast included", "Pool", "Restaurant", "Bar", "Air conditioning"],
      rooms: ["classic", "superior", "attic"],
      experiences: ["exp-city", "exp-sail"],
    },
    {
      id: "skogulv", name: "Skogulv", city: "Telemark", country: "Norway", region: "Fjords",
      blurb: "A pine forest lodge with a wood-fired sauna and a kitchen garden.",
      story: "Built from storm-felled pine, with a long table that seats the whole house for dinner.",
      img: "stays/stay-11.svg", palette: "dawn",
      rating: 4.8, reviews: 74, stars: 4, price: 380, tags: ["Forest", "Quiet", "Fireplace"],
      amenities: ["Free Wi-Fi", "Breakfast included", "Sauna", "Fireplace", "Parking"],
      rooms: ["alpine", "classic", "attic"],
      experiences: ["exp-forest", "exp-onsen"],
    },
    {
      id: "aurorahus", name: "Aurora Hús", city: "Reykjavík", country: "Iceland", region: "Capital",
      blurb: "A glass-walled guesthouse on the edge of the Reykjanes ridge, aurora from bed.",
      story: "Eight rooms, each with a skylight over the bed and a geothermal pool the size of a bathtub.",
      img: "stays/stay-12.svg", palette: "amber",
      rating: 4.7, reviews: 129, stars: 4, price: 450, tags: ["Aurora", "Design", "Spa"],
      amenities: ["Free Wi-Fi", "Breakfast included", "Spa", "Restaurant", "Airport transfer", "Free cancellation"],
      rooms: ["classic", "superior", "signature"],
      experiences: ["exp-heli", "exp-onsen"],
    },
  ];

  /* ---- build the room inventory from the catalogue -------------------- */
  function buildRooms(hotel) {
    const rnd = mulberry32(hotel.id.split("").reduce((a, c) => a + c.charCodeAt(0) * 31, 7));
    return hotel.rooms.map((key, i) => {
      const t = ROOM_TYPES[key];
      const jitter = 0.9 + rnd() * 0.28;
      const price = Math.round((hotel.price * t.mult * jitter) / 5) * 5;
      const available = Math.max(0, Math.floor(rnd() * 7));
      return {
        id: `${hotel.id}-${key}`,
        key,
        name: t.name,
        size: t.size,
        bed: t.bed,
        view: t.view,
        sleeps: t.sleeps,
        price,
        available,
        img: t.img,
        perks: i === 0 ? ["King bed", "Rain shower", "Nespresso"] : ["King bed", "Rain shower", "Minibar"],
      };
    });
  }

  HOTELS.forEach((h) => {
    h.rooms = buildRooms(h);
    /* each stay ships three companion shots: stay-NN-1..3 */
    const idx = (h.img.match(/(\d+)/) || [0, "01"])[1];
    h.gallery = [h.img, `stays/stay-${idx}-1.svg`, `stays/stay-${idx}-2.svg`, `stays/stay-${idx}-3.svg`]
      .filter((s, i, arr) => arr.indexOf(s) === i);
  });

  /* ---- destinations ---------------------------------------------------- */
  const DESTINATIONS = [
    { id: "kyoto", name: "Kyoto", country: "Japan", img: "dest/dest-kyoto.svg", hotels: 14, from: 210 },
    { id: "amalfi", name: "Amalfi Coast", country: "Italy", img: "dest/dest-amalfi.svg", hotels: 9, from: 340 },
    { id: "patagonia", name: "Patagonia", country: "Chile", img: "dest/dest-patagonia.svg", hotels: 6, from: 280 },
    { id: "marrakesch", name: "Marrakesh", country: "Morocco", img: "dest/dest-marrakech.svg", hotels: 11, from: 150 },
    { id: "reykjavik", name: "Reykjavík", country: "Iceland", img: "dest/dest-reykjavik.svg", hotels: 8, from: 300 },
    { id: "bora", name: "Bora Bora", country: "French Polynesia", img: "dest/dest-bora.svg", hotels: 4, from: 980 },
    { id: "cassis", name: "Cassis", country: "France", img: "dest/dest-kyoto-b.svg", hotels: 7, from: 260 },
    { id: "lakes", name: "Lake Como", country: "Italy", img: "dest/dest-lake.svg", hotels: 10, from: 240 },
  ];

  /* ---- experiences ----------------------------------------------------- */
  const EXPERIENCES = [
    { id: "exp-onsen", name: "Private onsen ritual", img: "exp/exp-onsen.svg", blurb: "Two hours in a cedar bathhouse with a tea ceremony and a cold plunge.", duration: "2.5 hrs", price: 120, tag: "Wellness" },
    { id: "exp-heli", name: "Glacier flight", img: "exp/exp-heli.svg", blurb: "A 50-minute heli drop onto a glacier with a guide and lunch in the snow.", duration: "3 hrs", price: 480, tag: "Adventure" },
    { id: "exp-sail", name: "Sunset sail", img: "exp/exp-sail.svg", blurb: "Two hours aboard a classic wooden sailer with a sommelier and canapés.", duration: "2 hrs", price: 190, tag: "On the water" },
    { id: "exp-vine", name: "Vineyard lunch", img: "exp/exp-vine.svg", blurb: "A four-course lunch in the vines with three wines poured by the maker.", duration: "4 hrs", price: 160, tag: "Food & wine" },
    { id: "exp-forest", name: "Night forest walk", img: "exp/exp-forest.svg", blurb: "A torch-lit walk with a naturalist, listening for owl and checking traps.", duration: "2 hrs", price: 70, tag: "Nature" },
    { id: "exp-city", name: "After-dark city tour", img: "exp/exp-city.svg", blurb: "Rooftops, back alleys and a closing bottle at a family-run bar.", duration: "3 hrs", price: 95, tag: "City" },
    { id: "exp-dune", name: "Dune bashja dinner", img: "exp/exp-dune.svg", blurb: "Camel to the dunes, then a tagine under a full sky of stars.", duration: "4 hrs", price: 140, tag: "Desert" },
    { id: "exp-reef", name: "Reef swim", img: "exp/exp-reef.svg", blurb: "Dawn reef swim with a marine biologist and a underwater camera review.", duration: "2 hrs", price: 110, tag: "On the water" },
  ];

  /* ---- press quotes ---------------------------------------------------- */
  const QUOTES = [
    { text: "The most quietly luxurious small collection in the world. Every property feels like a house, not a hotel.", source: "Condé Nast Traveller", year: 2026 },
    { text: "AURELIA has the rarest thing in hospitality: a real point of view.", source: "Monocle", year: 2025 },
    { text: "Booking took four taps. The stay took a week off my memory.", source: "Travel + Leisure", year: 2026 },
    { text: "If you care about where a bed came from, this is the list to read.", source: "Departures", year: 2025 },
  ];

  window.AURELIA = {
    brand: "AURELIA",
    currency: "$",
    hotels: HOTELS,
    destinations: DESTINATIONS,
    experiences: EXPERIENCES,
    quotes: QUOTES,
    amenities: AMENITIES,
    roomTypes: ROOM_TYPES,
    byId: (id) => HOTELS.find((h) => h.id === id) || null,
  };
})();
