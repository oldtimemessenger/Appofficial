/* ============================================================================
   Oldtime Custom Sticker Packs Catalog, Token Parser & Light Animation Engine
   363 individually separated transparent stickers across 16 curated packs.
   ============================================================================ */

import { AVATAR_STICKER_MOODS } from "./avatar-catalog.js";
import { renderPersonalAvatarStickerHtml } from "./avatar-studio.js";

const RECENT_STICKERS_KEY = "oldtime_recent_stickers_v1";

/**
 * Light micro-animations applied selectively to expressive stickers.
 * Keeps stickers charming and alive without overwhelming the UI.
 */
const STICKER_ANIMATIONS = {
  // Gentle float
  "roast/ghosting": "float",
  "roast/delulu": "float",
  "savage/ghosted": "float",
  "memes3d/ghosting": "float",
  "memes3d/delusional": "float",
  "crew/i-need-a-nap": "float",
  "quests/do-not-disturb": "float",
  "quests/i-need-a-nap": "float",
  "slang/ghosting": "float",
  "slang/delulu": "float",
  "reallife/mentally-here": "float",
  "moods/zen": "float",
  "moods/ghost": "float",
  "moods/sleepy": "float",
  "chaos/bubble-bath": "float",
  "pets/sleeping-pup": "float",
  "vibes/delulu-clouds": "float",
  "vibes/do-not-disturb": "float",
  "queen/delulu": "float",
  "queen/protect-peace": "float",
  "bros/sleepy": "float",
  "squad/sleepy": "float",

  // Playful bounce
  "roast/clownery": "bounce",
  "roast/hold-this-l": "bounce",
  "savage/certified-clown": "bounce",
  "savage/take-this-l": "bounce",
  "memes3d/clownery": "bounce",
  "crew/so-real": "bounce",
  "quests/squad-up": "bounce",
  "quests/party-of-one": "bounce",
  "slang/slay": "bounce",
  "reallife/clownery": "bounce",
  "oldtime/laugh": "bounce",
  "moods/rofl": "bounce",
  "moods/party": "bounce",
  "moods/cheer": "bounce",
  "chaos/big-laugh": "bounce",
  "chaos/surprise-box": "bounce",
  "chaos/happy-dance": "bounce",
  "pets/party-pup": "bounce",
  "pets/high-five": "bounce",
  "pets/birthday-duo": "bounce",
  "vibes/bestie-cheers": "bounce",
  "bros/lets-go": "bounce",
  "squad/lets-go": "bounce",
  "queen/bestie": "bounce",

  // Expressive tilt / wiggle
  "roast/who-asked": "wiggle",
  "roast/touch-grass": "wiggle",
  "savage/go-touch-grass": "wiggle",
  "savage/ratio": "wiggle",
  "memes3d/touch-grass": "wiggle",
  "memes3d/side-questing": "wiggle",
  "crew/on-my-way": "wiggle",
  "crew/spill-the-tea": "wiggle",
  "quests/on-my-way": "wiggle",
  "quests/feral-mode": "wiggle",
  "slang/spill-the-tea": "wiggle",
  "slang/vibes": "wiggle",
  "reallife/side-questing": "wiggle",
  "oldtime/wave": "wiggle",
  "oldtime/peek": "wiggle",
  "oldtime/boba": "wiggle",
  "moods/dj": "wiggle",
  "moods/selfie": "wiggle",
  "moods/peace": "wiggle",
  "chaos/peeking": "wiggle",
  "chaos/cheers": "wiggle",
  "pets/vibing-pup": "wiggle",
  "pets/peek-cat": "wiggle",
  "aesthetic/hi-kitty": "wiggle",
  "aesthetic/slay-mirror": "wiggle",
  "aesthetic/brb-poodle": "wiggle",
  "vibes/omw-pink": "wiggle",
  "bros/on-the-way": "wiggle",
  "squad/on-my-way": "wiggle",
  "queen/slay": "wiggle",
  "queen/omw": "wiggle",

  // Warm glow pulse
  "roast/main-character": "pulse",
  "roast/caught-in-4k": "pulse",
  "savage/main-character": "pulse",
  "memes3d/main-character": "pulse",
  "crew/no-cap": "pulse",
  "quests/iconic": "pulse",
  "quests/fast-travel": "pulse",
  "slang/main-character": "pulse",
  "slang/100-real": "pulse",
  "reallife/ate-no-crumbs": "pulse",
  "reallife/its-giving": "pulse",
  "oldtime/heart-eyes": "pulse",
  "moods/heart-hands": "pulse",
  "moods/starry": "pulse",
  "pets/love-pup": "pulse",
  "pets/box-cat": "pulse",
  "aesthetic/pink-bow": "pulse",
  "aesthetic/heart-mirror": "pulse",
  "vibes/main-character": "pulse",
  "vibes/love-you-mean-it": "pulse",
  "vibes/manifesting": "pulse",
  "bros/w-trophy": "pulse",
  "squad/w-trophy": "pulse",
  "queen/main-character": "pulse",
  "queen/fresh-set": "pulse",

  // High-energy micro-shake
  "roast/cap-detected": "shake",
  "roast/emotional-damage": "shake",
  "roast/npc-energy": "shake",
  "savage/cap-detected": "shake",
  "savage/cooked": "shake",
  "savage/stay-mad": "shake",
  "memes3d/emotional-damage": "shake",
  "memes3d/battery-1": "shake",
  "crew/unhinged": "shake",
  "quests/battery-1": "shake",
  "quests/unhinged": "shake",
  "slang/let-him-cook": "shake",
  "slang/roasted": "shake",
  "reallife/cringe-detected": "shake",
  "reallife/emotional-damage": "shake",
  "oldtime/fire-mad": "shake",
  "moods/mind-blown": "shake",
  "chaos/caffeinated": "shake",
  "chaos/furious": "shake",
  "chaos/scream": "shake",
  "pets/fiery-cat": "shake",
  "pets/iced-coffee": "shake",
  "vibes/99-plus": "shake",
  "vibes/5-more-mins": "shake",
  "squad/cooked": "shake",
  "queen/5-more-mins": "shake",
};

function makePack(id, name, iconStickerId, items) {
  const stickers = items.map(([slug, label, keywords]) => {
    const key = `${id}/${slug}`;
    return {
      key,
      pack: id,
      slug,
      label,
      keywords: `${label} ${keywords || ""} ${name}`.toLowerCase(),
      url: `/stickers/${id}/${slug}.png`,
      anim: STICKER_ANIMATIONS[key] || "",
    };
  });
  return {
    id,
    name,
    iconUrl: `/stickers/${id}/${iconStickerId}.png`,
    stickers,
  };
}

export const STICKER_PACKS = [
  makePack("roast", "Roast", "clownery", [
    ["who-asked", "Who Asked?", "who asked binoculars roast clapback"],
    ["skill-issue", "Skill Issue", "skill issue broken controller gamer roast"],
    ["clownery", "Clownery", "clownery circus clown nose funny"],
    ["zero-chill", "Zero Chill", "zero chill ice cube cold savage"],
    ["touch-grass", "Touch Grass", "touch grass outside hand grass"],
    ["rent-free", "Rent Free", "rent free brain house obsessed"],
    ["emotional-damage", "Emotional Damage", "emotional damage broken heart bandage"],
    ["delulu", "Delulu", "delulu crystal ball delusional magic"],
    ["wendys", "Sir This Is A Wendy's", "sir this is a wendys drive thru funny"],
    ["cap-detected", "Cap Detected", "cap detected siren lie cap alarm"],
    ["ok-boomer", "OK Boomer", "ok boomer flip phone old"],
    ["big-yikes", "Big Yikes", "big yikes hazard toxic awkward"],
    ["caught-in-4k", "Caught In 4K", "caught in 4k camera flash busted"],
    ["hold-this-l", "Hold This L", "hold this L trophy loss fail"],
    ["npc-energy", "NPC Energy", "npc energy low battery 1 percent"],
    ["no-thoughts", "No Thoughts", "no thoughts head empty brain cobweb"],
    ["ghosting", "Ghosting", "ghosting ghost phone ignoring"],
    ["lost-again", "Lost Again", "lost again map pin compass"],
    ["chronically-online", "Chronically Online", "chronically online phone cables screen"],
    ["main-character", "Main Character", "main character crown royalty"],
  ]),
  makePack("savage", "Savage", "certified-clown", [
    ["certified-clown", "Certified Clown", "certified clown circus tent shoes"],
    ["take-this-l", "Take This L", "take this L gold trophy loss"],
    ["who-asked", "Who Asked?", "who asked magnifying glass"],
    ["cry-about-it", "Cry About It", "cry about it tiny violin dramatic"],
    ["go-touch-grass", "Go Touch Grass", "go touch grass hand grass outside"],
    ["built-different", "Built Different (Wrong)", "built different dented toaster"],
    ["npc-energy", "NPC Energy", "npc energy exclamation mark quest"],
    ["zero-rizz", "Zero Rizz", "zero rizz tumbleweed dry"],
    ["cooked", "Cooked", "cooked burnt toast toaster doomed"],
    ["delulu", "Delulu", "delulu tin foil hat conspiracy"],
    ["mid", "Mid", "mid cardboard box plain basic"],
    ["ratio", "Ratio", "ratio megaphone loud clapback"],
    ["broke-behavior", "Broke Behavior", "broke behavior empty wallet moth"],
    ["seek-help", "Seek Help", "seek help dumpster fire chaos"],
    ["stay-mad", "Stay Mad", "stay mad whistling kettle steam"],
    ["lost-cause", "Lost Cause", "lost cause broken compass"],
    ["fake-news", "Fake News", "fake news newspaper cap"],
    ["ok-boomer", "OK Boomer", "ok boomer rotary phone"],
    ["you-tried", "You Tried", "you tried blue star participation trophy"],
    ["trash-take", "Trash Take", "trash take garbage can bad opinion"],
    ["cap-detected", "Cap Detected", "cap detected hat siren lie"],
    ["main-character", "Main Character Syndrome", "main character potato crown spotlight"],
    ["read-the-room", "Read The Room", "read the room private door awkward"],
    ["ghosted", "Ghosted", "ghosted sad blue ghost ignored"],
  ]),
  makePack("memes3d", "3D Memes", "big-yikes", [
    ["skill-issue", "Skill Issue", "skill issue broken gamepad"],
    ["touch-grass", "Touch Grass", "touch grass hand grass"],
    ["who-asked", "Who Asked?", "who asked binoculars compass"],
    ["clownery", "Clownery", "clownery red nose party horn"],
    ["big-yikes", "Big Yikes", "big yikes shocked face"],
    ["big-yikes-stare", "Big Yikes Stare", "big yikes blank stare awkward"],
    ["no-thoughts", "No Thoughts", "no thoughts lightbulb brain cute"],
    ["catch-this-l", "Catch This L", "catch this L hand confetti"],
    ["wendys", "Sir This Is A Wendy's", "wendys drive thru burger"],
    ["rent-free", "Rent Free", "rent free brain house"],
    ["emotional-damage", "Emotional Damage", "emotional damage crying heart"],
    ["broken-heart", "Heartbroken", "emotional damage bandaged broken heart"],
    ["battery-1", "Battery At 1%", "battery 1 percent dead phone low"],
    ["delusional", "Delusional", "delusional crystal ball clouds"],
    ["main-character", "Main Character", "main character crown spotlight"],
    ["cringe", "Cringe", "cringe eew stop hand"],
    ["ok-boomer", "OK Boomer", "ok boomer flip phone"],
    ["stuck-in-traffic", "Stuck In Traffic", "stuck in traffic cars late"],
    ["eta-never", "ETA: Never", "eta never melting clock calendar late"],
    ["lost-questing", "Lost Questing", "lost questing compass binoculars"],
    ["ghosting", "Ghosting", "ghosting ghost typing bubble"],
    ["side-questing", "Side Questing", "side questing backpack compass"],
    ["late-night-drive-thru", "Late Night Drive Thru", "late night drive thru burger fries"],
    ["roasted", "Roasted", "roasted marshmallow fire"],
    ["zero-chill", "Zero Chill", "zero chill ice cube"],
    ["sure-jan", "Sure Jan", "sure jan sarcastic doubt"],
    ["send-help", "Send Help", "send help waving hands hole"],
  ]),
  makePack("crew", "Crew", "spill-the-tea", [
    ["on-my-way", "On My Way", "on my way scooter omw"],
    ["spill-the-tea", "Spill The Tea", "spill the tea gossip besties"],
    ["side-eye", "Side Eye", "side eye judging suspicious"],
    ["no-cap", "No Cap", "no cap honest facts sparkles"],
    ["delulu", "Delulu", "delulu dizzy clouds daydream"],
    ["caught-in-4k", "Caught In 4K", "caught in 4k cameras busted"],
    ["who-asked", "Who Asked?", "who asked shrug whatever"],
    ["rent-free", "Rent Free", "rent free brain house"],
    ["so-real", "So Real", "so real high five agree facts"],
    ["unhinged", "Unhinged", "unhinged wild crazy chaotic"],
    ["girl-math", "Girl Math", "girl math shopping coffee self care"],
    ["boy-math", "Boy Math", "boy math gaming gym pizza"],
    ["it-is-what-it-is", "It Is What It Is", "it is what it is shrug accept"],
    ["i-need-a-nap", "I Need A Nap", "i need a nap sleepy yawn blanket"],
    ["per-my-last-email", "Per My Last Email", "per my last email work corporate"],
    ["my-back-hurts", "My Back Hurts", "my back hurts old pain"],
    ["too-old-gym", "Too Old For Gym Rat", "too old gym rat tired chair"],
    ["stuck-in-traffic", "Stuck In Traffic", "stuck in traffic driving car late"],
    ["late-night-run", "Late Night Run", "late night run coffee jog"],
    ["ok-boomer", "OK Boomer", "ok boomer newspaper grumpy"],
    ["back-in-my-day", "Back In My Day", "back in my day grandfather clock"],
    ["checking-facebook", "Checking Facebook", "checking facebook tablet grandma"],
    ["zero-chill", "Zero Chill", "zero chill freezing puffer jacket"],
    ["send-location", "Send Location", "send location map pin friends"],
  ]),
  makePack("quests", "Side Quest", "feral-mode", [
    ["late-night-drive-thru", "Late Night Drive Thru", "late night drive thru car food"],
    ["gym-rat", "Gym Rat", "gym rat mouse barbell workout"],
    ["airport-dad", "Airport Dad", "airport dad neck pillow early"],
    ["eta-never", "ETA: Never", "eta never melting clock late"],
    ["pin-dropped", "Pin Dropped", "pin dropped map location"],
    ["on-my-way", "On My Way", "on my way scooter omw"],
    ["out-of-office", "Out Of Office", "out of office island palm tree vacation"],
    ["feral-mode", "Feral Mode", "feral mode raccoon chaotic"],
    ["snack-run", "Snack Run", "snack run chips candy food"],
    ["gas-station-run", "Gas Station Run", "gas station run late night"],
    ["jet-lagged", "Jet Lagged", "jet lagged airplane window tired"],
    ["lost-again", "Lost Again", "lost again map question marks"],
    ["spawn-point", "Spawn Point", "spawn point home gamer"],
    ["fast-travel", "Fast Travel", "fast travel portal teleport"],
    ["safely-home", "Safely Home", "safely home house shield safe"],
    ["stuck-in-traffic", "Stuck In Traffic", "stuck in traffic cars jammed"],
    ["coffee-first", "Coffee First", "coffee first morning caffeine"],
    ["hangover-cure", "Hangover Cure", "hangover cure water pills recovery"],
    ["main-quest", "Main Quest", "main quest scroll compass"],
    ["touchdown", "Touchdown", "touchdown airplane landed"],
    ["vibing-solo", "Vibing Solo", "vibing solo headphones chill"],
    ["squad-up", "Squad Up", "squad up friends crew team"],
    ["party-of-one", "Party Of One", "party of one disco ball"],
    ["no-signal", "No Signal", "no signal static tv offline"],
    ["battery-1", "Battery At 1%", "battery 1 percent dead low"],
    ["be-so-for-real", "Be So For Real", "be so for real cat bffr"],
    ["no-thoughts", "No Thoughts Head Empty", "no thoughts head empty blank"],
    ["girl-math", "Girl Math", "girl math shopping cart"],
    ["boy-math", "Boy Math", "boy math bench press gym"],
    ["delusional", "Delusional", "delusional tiara crown"],
    ["iconic", "Iconic", "iconic thumbs up sparkles"],
    ["so-real", "So Real For That", "so real laughing crying"],
    ["it-is-what-it-is", "It Is What It Is", "it is what it is shrug"],
    ["elder-millennial", "Elder Millennial", "elder millennial retro computer coffee"],
    ["i-need-a-nap", "I Need A Nap", "i need a nap sleeping zzz"],
    ["tax-season", "Tax Season", "tax season calculator crying"],
    ["do-not-disturb", "Do Not Disturb", "do not disturb moon lock sleep"],
    ["roasted-yikes", "Roasted Yikes", "roasted yikes burn"],
    ["catch-this-l", "Catch This L", "catch this L hand"],
    ["bold-of-you", "Bold Of You", "bold of you pointing finger"],
    ["sure-jan", "Sure Jan", "sure jan doubt sarcastic"],
    ["checking-facebook", "Checking Facebook", "checking facebook computer"],
    ["back-in-1985", "Back In 1985", "back in 1985 cassette tape retro"],
    ["whose-mans", "Whose Mans Is This", "whose mans confused point"],
    ["wendys", "Sir This Is A Wendy's", "wendys drive thru"],
    ["unhinged", "Unhinged", "unhinged door screaming chaotic"],
    ["zero-chill", "Zero Chill", "zero chill ice cube"],
    ["touch-grass", "Touch Grass", "touch grass hand"],
    ["send-it", "Send It", "send it envelope full send"],
  ]),
  makePack("slang", "Slang", "let-him-cook", [
    ["omw-bed", "OMW (Still in Bed)", "omw still in bed sleeping late"],
    ["ghosting", "Ghosting", "ghosting neon ghost"],
    ["spill-the-tea", "Spill The Tea", "spill the tea teacup gossip"],
    ["no-cap", "No Cap", "no cap purple hat truth"],
    ["side-eye", "Side Eye", "side eye emoji judging"],
    ["touch-grass", "Touch Grass", "touch grass hand outside"],
    ["main-character", "Main Character", "main character gold crown"],
    ["delulu", "Delulu", "delulu pastel clouds dream"],
    ["slay", "Slay", "slay sword sparkles win"],
    ["brb-crying", "BRB Crying", "brb crying tears dramatic"],
    ["lowkey", "Lowkey", "lowkey gold key subtle"],
    ["vibes", "Vibes", "vibes retro groovy chill"],
    ["boomer-mode", "Boomer Mode", "boomer mode flip phone magnifying glass"],
    ["back-in-my-day", "Back In My Day", "back in my day rocking chair"],
    ["thumbs-up", "Thumbs Up", "thumbs up dad hand ok"],
    ["where-u-at", "Where U At?", "where u at map pin binoculars"],
    ["5-mins-away", "5 Mins Away", "5 mins away melting clock late"],
    ["staying-in", "Staying In", "staying in cat blanket cozy"],
    ["roasted", "Roasted", "roasted campfire marshmallows"],
    ["let-him-cook", "Let Him Cook", "let him cook chef hat fire"],
    ["cringe", "Cringe", "cringe grimace awkward"],
    ["rip-schedule", "RIP My Schedule", "rip my schedule tombstone busy"],
    ["adulting", "Adulting", "adulting tired coffee help"],
    ["send-help", "Send Help", "send help flare night sos"],
    ["100-real", "100% Real", "100 real camera flash truth"],
  ]),
  makePack("reallife", "Real Life", "ate-no-crumbs", [
    ["live-from-couch", "Live From The Couch", "live from the couch popcorn lazy"],
    ["escaped-house", "Escaped The House", "escaped the house open door outside"],
    ["side-questing", "Side Questing", "side questing map exclamation"],
    ["lost-in-sauce", "Lost In The Sauce", "lost in the sauce spicy bowl"],
    ["its-giving", "It's Giving...", "its giving finger heart sparkles"],
    ["not-me", "Not Me Doing This", "not me doing this sweat nervous"],
    ["rent-free", "Rent Free", "rent free brain house"],
    ["caught-in-4k", "Caught In 4K", "caught in 4k camera flash"],
    ["ate-no-crumbs", "Ate & Left No Crumbs", "ate left no crumbs sparkling plate"],
    ["understood-assignment", "Understood Assignment", "understood the assignment A plus"],
    ["mentally-here", "Mentally Here", "mentally here island beach vacation"],
    ["per-my-last-email", "Per My Last Email", "per my last email angry mug"],
    ["my-back-hurts", "My Back Hurts", "my back hurts spine pain"],
    ["in-this-economy", "In This Economy?!", "in this economy empty wallet moth"],
    ["canceled-plans", "Canceled Plans = Joy", "canceled plans joy cozy cat blanket"],
    ["too-old", "Too Old For This", "too old for this sleepy alarm clock"],
    ["skill-issue", "Skill Issue", "skill issue broken retro controller"],
    ["who-asked", "Who Asked?", "who asked binoculars"],
    ["cringe-detected", "Cringe Detected", "cringe detected radar alarm"],
    ["emotional-damage", "Emotional Damage", "emotional damage broken heart"],
    ["clownery", "Clownery", "clownery red clown nose"],
    ["ok-boomer", "OK Boomer", "ok boomer flip phone newspaper"],
    ["printed-email", "Printed This Email", "printed this email paper stack"],
    ["back-in-my-day", "Back In My Day...", "back in my day walking uphill snow"],
    ["send-location", "Send Location", "send location neon map pin"],
  ]),
  makePack("oldtime", "Oldtime", "wave", [
    ["wave", "Hey!", "hi hello wave greeting mascot"],
    ["laugh", "Haha", "laugh lol funny happy mascot"],
    ["heart-eyes", "Love It", "love heart eyes crush adore"],
    ["shocked", "Whoa!", "shocked surprised omg gasp"],
    ["crying", "Sobbing", "cry sad tears sobbing"],
    ["cool", "Cool", "cool shades sunglasses thumbs up"],
    ["fire-mad", "Furious", "mad angry fire rage heated"],
    ["peek", "Peeking", "peek shy sneaky hiding wall"],
    ["boba", "Boba Time", "boba tea drink sip cute"],
  ]),
  makePack("moods", "Moods", "starry", [
    ["sleepy", "Sleepy", "sleep tired zzz nap snooze"],
    ["mind-blown", "Mind Blown", "mind blown shocked explode wow"],
    ["rofl", "ROFL", "laughing crying lol funny floor"],
    ["facepalm", "Facepalm", "facepalm sigh awkward oops"],
    ["shy", "Shy", "shy blush cute bashful"],
    ["popcorn", "Drama", "popcorn watching tea movie snack"],
    ["selfie", "Selfie", "selfie photo phone peace wink"],
    ["heart-hands", "Heart Hands", "love heart hands sweet adore"],
    ["confused", "Huh?", "confused question what puzzled"],
    ["flex", "Flex", "strong flex gym muscle power"],
    ["party", "Party!", "party celebrate birthday confetti"],
    ["sick", "Not Feeling It", "sick fever thermometer tired"],
    ["ghost", "Ghosted", "ghost boo spooky disappear"],
    ["eye-roll", "Really?", "eye roll annoyed unimpressed"],
    ["cheer", "You Got This!", "cheerleader pom poms support hype"],
    ["zen", "Unbothered Zen", "zen peace meditate calm halo"],
    ["dj", "DJ Vibes", "dj music headphones party beat"],
    ["coffee", "Coffee Hug", "coffee warm cozy morning mug"],
    ["peace", "Peace", "peace wink chill friendly"],
    ["starry", "Starstruck", "stars excited amazed sparkle"],
  ]),
  makePack("chaos", "Chaos", "happy-dance", [
    ["shades", "Too Smooth", "shades cool confident slick"],
    ["poker", "Poker Face", "blank stare awkward silent"],
    ["big-laugh", "Dying Laughing", "laughing huge grin hilarious"],
    ["surprise-box", "Surprise!", "gift box pop confetti celebrate"],
    ["bubble-bath", "Self Care", "bath bubbles scrub relax"],
    ["melted", "Melted", "melted exhausted done puddle"],
    ["reading", "Studying", "reading book smart nerd"],
    ["cheers", "Cheers!", "cheers drink toast mug celebration"],
    ["bawling", "Bawling", "crying waterfall sad dramatic"],
    ["scream", "AAAAH!", "screaming panic loud yell"],
    ["side-eye", "Suspicious", "side eye thinking doubt hmm"],
    ["happy-dance", "Happy Dance", "dance wiggle excited vibe"],
    ["caffeinated", "Overcaffeinated", "coffee shaking wide eyes wired"],
    ["peeking", "Watching You", "peeking table curious eyes"],
    ["trash-can", "Hot Mess", "trash can banana messy funny"],
    ["sweat", "Nervous", "nervous awkward sweat smile"],
    ["furious", "Rage Mode", "angry yelling mad steam"],
    ["lucky", "Feeling Lucky", "clover lucky smirk sneaky"],
    ["sour", "Yikes", "sour cringe ew gross"],
    ["plotting", "Plotting", "evil scheme mischievous smirk"],
  ]),
  makePack("pets", "Pets", "too-cool", [
    ["too-cool", "Too Cool", "cat sunglasses cool chill"],
    ["iced-coffee", "Iced Coffee", "dog wired coffee chaotic"],
    ["melted-done", "Melted / Done", "cat melted tired exhausted done"],
    ["party-pup", "Yay!", "dog party confetti happy jump"],
    ["grumpy-cat", "Over It", "grumpy cat annoyed crossed arms"],
    ["sobbing-pup", "Sobbing", "dog crying sad tears"],
    ["box-cat", "Ooh!", "cat box sparkle eyes cute"],
    ["sleeping-pup", "Zzz", "dog sleeping nap snooze"],
    ["fiery-cat", "Spicy Cat", "angry cat fire mad fierce"],
    ["love-pup", "Sending Love", "dog heart love adorable"],
    ["study-cat", "Focus Mode", "cat reading book serious"],
    ["vibing-pup", "Vibing", "dog headphones music jam"],
    ["peek-cat", "Peeking", "cat peeking corner sneaky"],
    ["nervous-pup", "Awkward", "dog nervous sweating smile"],
    ["high-five", "High Five!", "cat dog besties high five"],
    ["if-i-fits", "If I Fits, I Sits", "cat cup cozy cute"],
    ["pizza-pup", "Pizza Time", "dog eating pizza hungry food"],
    ["facepalm-cat", "Facepalm", "cat facepalm sigh done"],
    ["puppy-eyes", "Please?", "puppy eyes begging cute"],
    ["birthday-duo", "Celebrate!", "cat dog party hat birthday"],
  ]),
  makePack("aesthetic", "Soft Pink", "omg-cat", [
    ["matcha-bow", "Iced Matcha", "matcha latte bow pink aesthetic"],
    ["omg-cat", "OMG", "omg kitty cat surprised cute"],
    ["pink-bow", "Ribbon Bow", "pink bow coquette cute pretty"],
    ["slay-mirror", "Slay", "slay mirror glam fabulous"],
    ["hi-kitty", "Hi Kitty", "cat bow wave cute sweet"],
    ["period-cherry", "Period.", "period cherry pink aesthetic"],
    ["lip-gloss", "Lip Gloss", "lip gloss kiss makeup glam"],
    ["heart-shades", "Heart Shades", "heart sunglasses pink cute"],
    ["spa-mask", "Spa Day", "spa mask skincare cucumbers relax"],
    ["brb-poodle", "BRB", "brb poodle sunglasses wave"],
    ["shopping-bags", "Retail Therapy", "shopping bags spree fashion"],
    ["girl-math", "Girl Math", "girl math calculator coins"],
    ["sweet-poodle", "Sweet Pup", "poodle bow flower cute"],
    ["claw-clip", "Claw Clip", "claw clip hair aesthetic"],
    ["busy-phone", "Busy", "busy flip phone pink y2k"],
    ["fuzzy-slippers", "Cozy Mode", "slippers fuzzy pink cozy"],
    ["heart-mirror", "Mirror Mirror", "heart mirror cute bow"],
    ["girl-pop", "Girl!", "girl bestie excited flowers"],
    ["bouquet", "Flowers For You", "tulips flowers bouquet gift"],
    ["matcha-cup", "Matcha & Macaron", "matcha tea macaron cafe cozy"],
  ]),
  makePack("vibes", "Vibes", "main-character", [
    ["spilling-tea", "Spilling Tea", "tea gossip drama cup"],
    ["not-leaving", "Not Leaving", "cozy blanket couch stay home"],
    ["99-plus", "99+ Notifs", "phone notifications blowing up popular"],
    ["omw-pink", "OMW", "on my way car sleeping late"],
    ["emotional-support", "Emotional Support", "water bottle iced coffee"],
    ["main-character", "Main Character", "tiara sunglasses queen main character"],
    ["side-eye-cat", "Side-Eye", "side eye cat matcha judging"],
    ["nothing-to-wear", "Nothing To Wear", "closet outfit send help"],
    ["add-to-cart", "Add To Cart!", "shopping cart bags treat yourself"],
    ["delulu-clouds", "Delulu", "delulu clouds dreamy daydream"],
    ["do-not-disturb", "Do Not Disturb", "sleep mask headphones peace"],
    ["5-more-mins", "5 More Mins", "alarm clock snooze morning"],
    ["bestie-cheers", "Bestie!", "bestie iced coffee cheers friends"],
    ["fresh-manicure", "Fresh Manicure", "nails manicure polish glam"],
    ["i-told-you-so", "I Told You So", "wink smug told you so"],
    ["fainting", "Fainting", "dramatic tired fainting bed"],
    ["breakfast-combo", "Breakfast Combo", "protein iced coffee morning"],
    ["manifesting", "Manifesting", "journal manifesting goals heart"],
    ["wait-what-cat", "Wait What?!", "shocked cat phone gossip"],
    ["love-you-mean-it", "Love You Mean It", "heart lock love sweet"],
  ]),
  makePack("bros", "Bro Energy", "lets-go", [
    ["say-less", "Say Less", "say less sunglasses cool gotcha"],
    ["bro", "Bro...", "bro shocked disbelief awkward"],
    ["on-the-way", "On The Way", "omw car sleeping late"],
    ["locked-in", "Locked In", "gamer headset controller focused"],
    ["gym-time", "Gym Time", "dumbbell workout protein gym"],
    ["chillin", "Chillin'", "couch gaming relaxing snacks"],
    ["no-cap", "No Cap", "no cap honest truth hands up"],
    ["w-trophy", "Big W", "win trophy champion victory"],
    ["l-facepalm", "Take The L", "L loss facepalm fail"],
    ["hungry", "Hungry", "burger pizza food starving"],
    ["broke", "Broke", "empty wallet moth broke money"],
    ["lets-go", "Let's Go!", "hyped excited celebrate win"],
    ["sleepy", "Sleepy", "tired energy drink exhausted"],
    ["my-bad", "My Bad", "sorry oops my bad awkward"],
    ["goat", "GOAT", "goat crown shades greatest"],
    ["bruh-dog", "Bruh", "bruh dog unimpressed deadpan"],
    ["gg", "GG", "good game controller gaming"],
    ["beer-time", "Cheers!", "drinks cheers weekend celebrate"],
    ["fixing-it", "Fixing It", "wrench duct tape repair"],
    ["bet-bump", "Bet", "fist bump deal bet agree"],
  ]),
  makePack("squad", "Squad", "aight-bet", [
    ["say-less", "Say Less", "say less sunglasses cool"],
    ["aight-bet", "Aight Bet", "aight bet deal agree cool"],
    ["cooked", "Cooked", "cooked stressed panic doomed"],
    ["locked-in", "Locked In", "gaming headset focused locked in"],
    ["fresh-cut", "Fresh Cut", "haircut fade mirror fresh"],
    ["my-bad", "My Bad", "sorry oops my bad"],
    ["no-cap", "No Cap", "no cap facts truth honest"],
    ["bruh", "Bruh", "bruh unimpressed seriously"],
    ["lets-go", "Let's Go!", "hype excited arms up win"],
    ["on-my-way", "On My Way", "omw car still asleep late"],
    ["chillin", "Chillin'", "couch relax vibe chill"],
    ["gym-time", "Gym Time", "dumbbell workout flex gym"],
    ["hungry", "Hungry", "burger fries eating food"],
    ["sleepy", "Sleepy", "tired energy drink sleepy"],
    ["w-trophy", "Big W", "trophy winner champion confetti"],
    ["l-hoodie", "L", "L facepalm hoodie loss"],
    ["goat", "GOAT", "goat legend shades gold chain"],
    ["clean", "Clean", "clean fit fresh jacket sharp"],
    ["hold-up", "Hold Up", "wait pause stop hold up"],
    ["respect", "Respect", "respect chest tap salute"],
  ]),
  makePack("queen", "Queen", "slay", [
    ["periodt", "Periodt", "periodt braids snap facts"],
    ["spilling-tea", "Spilling Tea", "tea gossip pouring cup"],
    ["silk-press", "Silk Press", "hair silk press glam smile"],
    ["dont-touch-hair", "Don't Touch My Hair", "bantu knots hair boundaries"],
    ["bonnet-on", "Bonnet On", "bonnet cozy mug robe night"],
    ["slay", "Slay", "slay sunglasses fabulous pose"],
    ["main-character", "Main Character", "tiara afro shades queen"],
    ["side-eye", "Side-Eye", "side eye iced coffee judging"],
    ["bestie", "Bestie!", "besties friends drinks hugs"],
    ["add-to-cart", "Add To Cart", "shopping bags phone spree"],
    ["omw", "OMW", "omw car sleeping late"],
    ["not-leaving", "Not Leaving", "blanket cozy mug homebody"],
    ["fresh-set", "Fresh Set", "nails manicure fresh set glam"],
    ["wait-what", "Wait What?!", "shocked phone gossip disbelief"],
    ["protect-peace", "Protect My Peace", "meditate calm peace zen"],
    ["girl-math", "Girl Math", "calculator coffee coins math"],
    ["5-more-mins", "5 More Mins", "alarm clock sleeping headwrap"],
    ["unbothered", "Unbothered", "shades drink braids chill"],
    ["delulu", "Delulu", "clouds hearts daydream cute"],
    ["say-less", "Say Less", "say less confident got it"],
  ]),
];

export const ALL_STICKERS = STICKER_PACKS.flatMap(pack => pack.stickers);
const STICKER_MAP = new Map(ALL_STICKERS.map(s => [s.key, s]));

export function getPersonalAvatarStickers() {
  return AVATAR_STICKER_MOODS.map(m => ({
    key: `avatar/${m.id}`,
    pack: "avatar",
    slug: m.id,
    moodId: m.id,
    isAvatar: true,
    label: m.label,
    keywords: `${m.label} ${m.id} avatar me personal`.toLowerCase(),
    anim: m.anim || "float",
  }));
}

const AVATAR_STICKER_MAP = new Map(getPersonalAvatarStickers().map(s => [s.moodId, s]));

export const STICKER_TOKEN_RE = /\[\[(?:stk:([a-z0-9_-]+\/[a-z0-9_-]+)|avstk:([a-z0-9_-]+))\]\]/gi;

export function getStickerByKey(key) {
  const clean = String(key || "").trim().toLowerCase();
  if (clean.startsWith("avatar/")) {
    return AVATAR_STICKER_MAP.get(clean.slice("avatar/".length)) || null;
  }
  return STICKER_MAP.get(clean) || null;
}

export function formatStickerToken(stickerOrKey) {
  if (typeof stickerOrKey === "object" && stickerOrKey?.isAvatar && stickerOrKey?.moodId) {
    return `[[avstk:${stickerOrKey.moodId}]]`;
  }
  const key = typeof stickerOrKey === "string" ? stickerOrKey : stickerOrKey?.key;
  if (!key) return "";
  if (key.startsWith("avatar/")) return `[[avstk:${key.slice("avatar/".length)}]]`;
  return `[[stk:${key}]]`;
}

export function parseSingleStickerToken(text) {
  const trimmed = String(text || "").trim();
  const avMatch = trimmed.match(/^\[\[avstk:([a-z0-9_-]+)\]\]$/i);
  if (avMatch) {
    return AVATAR_STICKER_MAP.get(avMatch[1].toLowerCase()) || null;
  }
  const match = trimmed.match(/^\[\[stk:([a-z0-9_-]+\/[a-z0-9_-]+)\]\]$/i);
  if (!match) return null;
  return getStickerByKey(match[1]);
}

export function stripStickerTokensForPreview(text) {
  const single = parseSingleStickerToken(text);
  if (single) return `Sticker · ${single.label}`;
  return String(text || "").replace(STICKER_TOKEN_RE, (_, stkKey, avMood) => {
    const s = avMood ? AVATAR_STICKER_MAP.get(String(avMood).toLowerCase()) : getStickerByKey(stkKey);
    return s ? `[${s.label}]` : "[Sticker]";
  });
}

export function searchStickers(query) {
  const q = String(query || "").trim().toLowerCase();
  const pool = [...getPersonalAvatarStickers(), ...ALL_STICKERS];
  if (!q) return ALL_STICKERS;
  const terms = q.split(/\s+/).filter(Boolean);
  return pool.filter(s => terms.every(t => s.keywords.includes(t) || s.slug.includes(t)));
}

export function getRecentStickers() {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_STICKERS_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw.map(getStickerByKey).filter(Boolean);
  } catch {
    return [];
  }
}

export function rememberRecentSticker(key) {
  const sticker = getStickerByKey(key);
  if (!sticker) return;
  try {
    const prev = getRecentStickers().map(s => s.key).filter(k => k !== sticker.key);
    localStorage.setItem(RECENT_STICKERS_KEY, JSON.stringify([sticker.key, ...prev].slice(0, 24)));
  } catch { /* ignore */ }
}

export function renderStickerMarkup(sticker, { size = "md", className = "", decorative = false } = {}) {
  if (!sticker) return "";
  if (sticker.isAvatar && sticker.moodId) {
    return renderPersonalAvatarStickerHtml(sticker.moodId, { size, className });
  }
  const animClass = sticker.anim ? ` ot-stk-anim-${sticker.anim}` : "";
  const sizeClass = ` ot-stk-size-${size}`;
  const extra = className ? ` ${className}` : "";
  const altAttr = decorative ? 'alt="" aria-hidden="true"' : `alt="${sticker.label.replace(/"/g, "&quot;")}"`;
  return `<span class="ot-sticker-wrap${sizeClass}${animClass}${extra}" data-sticker-key="${sticker.key}" title="${sticker.label.replace(/"/g, "&quot;")}"><img class="ot-sticker-img" src="${sticker.url}" ${altAttr} loading="lazy" decoding="async" draggable="false" /></span>`;
}

export const PEEL_STICKER_ICON_SVG = `<svg class="ot-peel-sticker-ic" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 20.5H7.5A4 4 0 0 1 3.5 16.5V7.5A4 4 0 0 1 7.5 3.5h9A4 4 0 0 1 20.5 7.5V14c0 1.1-.45 2.15-1.22 2.92l-2.36 2.36A4.1 4.1 0 0 1 14 20.5Z"/><path d="M14.5 20.3V16.5a2 2 0 0 1 2-2h3.8"/><circle cx="9.2" cy="10" r="1.15" fill="currentColor" stroke="none"/><circle cx="14.8" cy="10" r="1.15" fill="currentColor" stroke="none"/><path d="M9 13.5c.8 1.1 1.9 1.65 3 1.65 1.1 0 2.2-.55 3-1.65"/></svg>`;

export function renderRichTextWithStickers(rawText, formatPlainText, { singleSize = "comment", inlineSize = "inline", blockClass = "ot-comment-sticker-block" } = {}) {
  const text = String(rawText || "");
  const single = parseSingleStickerToken(text);
  if (single) {
    return `<span class="${blockClass}">${renderStickerMarkup(single, { size: singleSize })}</span>`;
  }
  const re = new RegExp(STICKER_TOKEN_RE.source, "gi");
  let last = 0;
  let out = "";
  let match;
  while ((match = re.exec(text)) !== null) {
    if (match.index > last) out += formatPlainText(text.slice(last, match.index));
    const stk = match[2] ? AVATAR_STICKER_MAP.get(match[2].toLowerCase()) : getStickerByKey(match[1]);
    out += stk ? renderStickerMarkup(stk, { size: inlineSize }) : formatPlainText(match[0]);
    last = re.lastIndex;
  }
  if (last < text.length) out += formatPlainText(text.slice(last));
  return out;
}

