export const TOPICS = [
  {
    id: "relationship-humor",
    label: "Relationship Humor",
    terms: ["relationship humor", "couple comedy", "couples comedy"],
  },
  {
    id: "dating-humor",
    label: "Dating Humor",
    terms: ["dating humor", "first date joke", "dating comedy"],
  },
  {
    id: "nba",
    label: "NBA",
    terms: ["nba", "basketball", "lebron", "lakers", "celtics", "warriors", "dunk", "playoffs", "hoops"],
  },
  {
    id: "humor",
    label: "Humor",
    terms: ["funny", "joke", "jokes", "laugh", "laughing", "comedy", "hilarious", "meme", "memes", "lol", "lmao"],
  },
  {
    id: "relationships",
    label: "Relationships",
    terms: ["boyfriend", "girlfriend", "husband", "wife", "partner", "couple", "couples", "relationship", "relationships", "marriage"],
  },
  {
    id: "dating",
    label: "Dating",
    terms: ["date night", "first date", "dating", "date", "hinge", "tinder", "crush", "situationship"],
  },
  {
    id: "food",
    label: "Food",
    terms: ["food", "dinner", "lunch", "breakfast", "brunch", "recipe", "cooking", "cook", "restaurant", "coffee", "cafe", "pizza", "pasta", "baking"],
  },
  {
    id: "travel",
    label: "Travel",
    terms: ["travel", "road trip", "vacation", "flight", "airport", "hotel", "beach", "trip", "explore", "passport", "itinerary"],
  },
  {
    id: "fashion",
    label: "Fashion",
    terms: ["fashion", "outfit", "ootd", "style", "streetwear", "sneakers", "wardrobe", "fit check", "vintage"],
  },
  {
    id: "beauty",
    label: "Beauty",
    terms: ["beauty", "makeup", "skincare", "hair", "glam", "routine", "lip gloss", "fragrance"],
  },
  {
    id: "music",
    label: "Music",
    terms: ["music", "song", "album", "concert", "vinyl", "playlist", "beat", "singing", "live set", "radio"],
  },
];

function normalize(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[#@]/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function postText(post) {
  const placeLabel = post?.place?.label || post?.place?.name || "";
  return normalize(
    [
      post?.caption,
      post?.text,
      post?.sound,
      post?.location,
      placeLabel,
      ...(Array.isArray(post?.tags) ? post.tags : []),
    ].join(" "),
  );
}

function hasTerm(padded, term) {
  const norm = normalize(term);
  return norm.length > 0 && padded.includes(` ${norm} `);
}

export function classifyDiscovery(post) {
  const text = postText(post);
  if (!text) return [];
  const padded = ` ${text} `;
  const matchedIds = new Set();

  for (const topic of TOPICS) {
    if (topic.terms.some((term) => hasTerm(padded, term))) {
      matchedIds.add(topic.id);
    }
  }

  if (matchedIds.has("humor") && matchedIds.has("dating")) {
    matchedIds.add("dating-humor");
  }
  if (matchedIds.has("humor") && matchedIds.has("relationships") && !matchedIds.has("dating")) {
    matchedIds.add("relationship-humor");
  }

  return TOPICS.filter((topic) => matchedIds.has(topic.id)).map(({ id, label }) => ({
    id,
    label,
  }));
}
