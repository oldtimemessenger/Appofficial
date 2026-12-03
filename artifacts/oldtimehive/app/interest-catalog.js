export const INTEREST_MAX_DEFAULT = 10;

export const INTEREST_CATEGORIES = [
  {
    id: "animals",
    label: "Animals",
    items: [
      { id: "animal-husbandry", label: "Animal Husbandry", emoji: "👩‍🌾" },
      { id: "cats", label: "Cats", emoji: "🐱" },
      { id: "dogs", label: "Dogs", emoji: "🐶" },
    ],
  },
  {
    id: "arts-hobbies",
    label: "Arts & Hobbies",
    items: [
      { id: "art", label: "Art", emoji: "🎨" },
      { id: "book-collection", label: "Book Collection", emoji: "📚" },
      { id: "dance", label: "Dance", emoji: "💃" },
      { id: "embroidery", label: "Embroidery", emoji: "🧵" },
      { id: "guitar", label: "Guitar", emoji: "🎸" },
      { id: "k-pop", label: "K-Pop", emoji: "🎤" },
      { id: "legos", label: "Legos", emoji: "🧱" },
      { id: "music-arts", label: "Music & Arts", emoji: "🎶" },
      { id: "musical-instrument", label: "Musical Instrument", emoji: "🎼" },
      { id: "piano", label: "Piano", emoji: "🎹" },
      { id: "singing", label: "Singing", emoji: "🎤" },
      { id: "theater", label: "Theater", emoji: "🎭" },
    ],
  },
  {
    id: "entertainment-media",
    label: "Entertainment & Media",
    items: [
      { id: "anime", label: "Anime", emoji: "🎌" },
      { id: "cinema", label: "Cinema", emoji: "🍿" },
      { id: "film-critiques", label: "Film Critiques", emoji: "📝" },
      { id: "gilmore-girls", label: "Gilmore Girls", emoji: "☕" },
      { id: "ginny-and-georgia", label: "Ginny And Georgia", emoji: "👤" },
      { id: "gossip-girl", label: "Gossip Girl", emoji: "💋" },
      { id: "greys-anatomy", label: "Grey's Anatomy", emoji: "🏥" },
      { id: "love-island", label: "Love Island", emoji: "💘" },
      { id: "marvel", label: "Marvel", emoji: "🦸" },
      { id: "memes", label: "Memes", emoji: "😂" },
      { id: "movies", label: "Movies", emoji: "🎬" },
      { id: "netflix", label: "Netflix", emoji: "", badge: "N" },
      { id: "outer-banks", label: "Outer Banks", emoji: "🏖️" },
      { id: "series", label: "Series", emoji: "📺" },
      { id: "squid-game", label: "Squid Game", emoji: "🦑" },
      { id: "stranger-things", label: "Stranger Things", emoji: "🧇" },
      { id: "supernatural", label: "Supernatural", emoji: "👻" },
      { id: "the-office", label: "The Office", emoji: "🏢" },
      { id: "the-rookie", label: "The Rookie", emoji: "👮" },
      { id: "the-summer-i-turned-pretty", label: "The Summer I Turned Pretty", emoji: "☀️" },
    ],
  },
  {
    id: "food-drink",
    label: "Food & Drink",
    items: [
      { id: "brewing-beer", label: "Brewing Beer", emoji: "🍺" },
      { id: "cheese-making", label: "Cheese Making", emoji: "🧀" },
      { id: "coffee", label: "Coffee", emoji: "☕" },
      { id: "eating", label: "Eating", emoji: "🍽️" },
      { id: "food", label: "Food", emoji: "🍜" },
      { id: "patisserie", label: "Patisserie", emoji: "🍰" },
    ],
  },
  {
    id: "lifestyle-wellbeing",
    label: "Lifestyle & Well-being",
    items: [
      { id: "beach", label: "Beach", emoji: "🏖️" },
      { id: "family", label: "Family", emoji: "👥" },
      { id: "friends", label: "Friends", emoji: "👫" },
      { id: "makeup", label: "Makeup", emoji: "💄" },
      { id: "meditation", label: "Meditation", emoji: "🧘" },
      { id: "nails", label: "Nails", emoji: "💅" },
      { id: "shopping", label: "Shopping", emoji: "🛍️" },
      { id: "summer", label: "Summer", emoji: "☀️" },
      { id: "sunsets", label: "Sunsets", emoji: "🌅" },
      { id: "tanning", label: "Tanning", emoji: "🧴" },
      { id: "travel-tourism", label: "Travel & Tourism", emoji: "✈️" },
      { id: "yoga", label: "Yoga", emoji: "🧘" },
    ],
  },
  {
    id: "motorsports-vehicles",
    label: "Motorsports & Vehicles",
    items: [
      { id: "car-photography", label: "Car Photography", emoji: "📸" },
      { id: "cars", label: "Cars", emoji: "🚗" },
      { id: "driving-course", label: "Driving Course", emoji: "🛣️" },
      { id: "f1-formula-1", label: "F1 / Formula 1", emoji: "🏎️" },
      { id: "motorcycles", label: "Motorcycles", emoji: "🏍️" },
      { id: "motorsports", label: "Motorsports", emoji: "🏁" },
    ],
  },
  {
    id: "other",
    label: "Other",
    items: [
      { id: "hunting", label: "Hunting", emoji: "🏹" },
      { id: "investment", label: "Investment", emoji: "📈" },
    ],
  },
  {
    id: "spirituality-beliefs",
    label: "Spirituality & Beliefs",
    items: [
      { id: "agnosticism", label: "Agnosticism", emoji: "❓" },
      { id: "atheism", label: "Atheism", emoji: "🚫" },
      { id: "bahai-faith", label: "Bahá'í Faith", emoji: "🕊️" },
      { id: "buddhism", label: "Buddhism", emoji: "☸️" },
      { id: "christianity", label: "Christianity", emoji: "✝️" },
      { id: "church", label: "Church", emoji: "⛪" },
      { id: "confucianism", label: "Confucianism", emoji: "🎎" },
      { id: "god", label: "God", emoji: "✨" },
      { id: "gurdwara", label: "Gurdwara", emoji: "🛕" },
      { id: "hinduism", label: "Hinduism", emoji: "🕉️" },
      { id: "indigenous-spirituality", label: "Indigenous Spirituality", emoji: "🪶" },
      { id: "islam", label: "Islam", emoji: "🕌" },
      { id: "jainism", label: "Jainism", emoji: "🙏" },
      { id: "jesus", label: "Jesus", emoji: "🙏" },
      { id: "judaism", label: "Judaism", emoji: "✡️" },
      { id: "mosque", label: "Mosque", emoji: "🕌" },
      { id: "paganism", label: "Paganism", emoji: "🌿" },
      { id: "secular-humanism", label: "Secular Humanism", emoji: "🌍" },
      { id: "shinto", label: "Shinto", emoji: "⛩️" },
      { id: "shrine", label: "Shrine", emoji: "⛩️" },
      { id: "sikhism", label: "Sikhism", emoji: "🪔" },
      { id: "synagogue", label: "Synagogue", emoji: "🏛️" },
      { id: "taoism", label: "Taoism", emoji: "☯️" },
      { id: "temple", label: "Temple", emoji: "⛩️" },
    ],
  },
  {
    id: "sports-fitness",
    label: "Sports & Fitness",
    items: [
      { id: "baseball", label: "Baseball", emoji: "⚾" },
      { id: "basketball", label: "Basketball", emoji: "🏀" },
      { id: "cheerleading", label: "Cheerleading", emoji: "📣" },
      { id: "climbing", label: "Climbing", emoji: "🧗" },
      { id: "equestrianism", label: "Equestrianism", emoji: "🏇" },
      { id: "football", label: "Football", emoji: "⚽" },
      { id: "gymnastics", label: "Gymnastics", emoji: "🤸" },
      { id: "skiing", label: "Skiing", emoji: "⛷️" },
      { id: "softball", label: "Softball", emoji: "🥎" },
      { id: "tennis", label: "Tennis", emoji: "🎾" },
      { id: "weightlifting", label: "Weightlifting", emoji: "🏋️" },
      { id: "working-out", label: "Working Out", emoji: "💪" },
      { id: "wrestling", label: "Wrestling", emoji: "🤼" },
    ],
  },
  {
    id: "technology",
    label: "Technology",
    items: [
      { id: "roblox", label: "Roblox", emoji: "🎮" },
      { id: "technology", label: "Technology", emoji: "💻" },
      { id: "short-video", label: "Short Video", emoji: "" },
    ],
  },
];

export const PROFILE_INTERESTS = INTEREST_CATEGORIES.flatMap(category =>
  category.items.map(item => ({
    ...item,
    categoryId: category.id,
    categoryLabel: category.label,
  }))
);

export const MAIN_INTEREST_TOPICS = PROFILE_INTERESTS;
export const MAIN_INTEREST_IDS = PROFILE_INTERESTS.map(item => item.id);
export const INTEREST_GROUPS = INTEREST_CATEGORIES.map(category => ({
  id: category.id,
  label: category.label,
  items: category.items.map(item => item.id),
}));

const INTEREST_BY_KEY = new Map();
for (const item of PROFILE_INTERESTS) {
  INTEREST_BY_KEY.set(item.id.toLowerCase(), item);
  INTEREST_BY_KEY.set(item.label.toLowerCase(), item);
}

const LEGACY_ALIASES = {
  music: "music-arts",
  fitness: "working-out",
  travel: "travel-tourism",
  tech: "technology",
  gaming: "roblox",
  pets: "dogs",
  beauty: "makeup",
  wellness: "meditation",
  entertainment: "movies",
  sports: "basketball",
  "formula-1": "f1-formula-1",
  fashion: "shopping",
  photography: "car-photography",
  soccer: "football",
  "american-football": "football",
};

export function findInterestMeta(rawValue) {
  const clean = String(rawValue ?? "").trim();
  if (!clean) return null;
  const key = clean.toLowerCase();
  if (INTEREST_BY_KEY.has(key)) return INTEREST_BY_KEY.get(key);
  const alias = LEGACY_ALIASES[key];
  if (alias && INTEREST_BY_KEY.has(alias)) return INTEREST_BY_KEY.get(alias);
  return null;
}

export function formatInterestDisplay(rawValue) {
  const clean = String(rawValue ?? "").trim();
  const meta = findInterestMeta(clean);
  if (meta) return meta;
  const label = clean
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, ch => ch.toUpperCase());
  return {
    id: clean,
    label: label || clean,
    emoji: "✨",
    badge: "",
    custom: true,
  };
}

const terms = {};
for (const item of PROFILE_INTERESTS) {
  const labelLower = item.label.toLowerCase();
  const words = labelLower.split(/[^a-z0-9]+/).filter(word => word.length > 2);
  terms[item.id] = [...new Set([labelLower, item.id, ...words])];
}
terms.food = ["food", "recipe", "cooking", "restaurant", "cafe", "dining", "eating"];
terms.coffee = ["coffee", "cafe", "espresso", "latte", "matcha"];
terms["music-arts"] = ["music", "song", "singer", "band", "concert", "arts"];
terms["travel-tourism"] = ["travel", "tourism", "trip", "vacation", "roadtrip", "flight"];
terms["working-out"] = ["working out", "workout", "fitness", "gym", "exercise"];
terms["f1-formula-1"] = ["f1", "formula 1", "formula one", "racing", "motorsport"];
terms.cars = ["cars", "car", "automotive", "drive", "driving"];
terms.technology = ["technology", "tech", "software", "gadgets", "ai", "coding"];
terms.movies = ["movies", "movie", "film", "cinema", "shows"];
terms.memes = ["memes", "meme", "funny", "comedy", "humor"];
export const INTEREST_SEARCH_TERMS = terms;
