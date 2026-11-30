import { and, eq, inArray, isNull } from "drizzle-orm";
import { savedLooks, users, wardrobeItems } from "../drizzle/schema";
import { DEMO_EMAIL, DEMO_PASSWORD, hashPassword } from "./auth";
import { getDb } from "./db";

const neutralProductPlaceholder = "/images/product-placeholder.svg";

// Use individual generated product photos when generation succeeded; otherwise use a clearly neutral fallback.
const productPhoto = {
  whiteShirt:
    "/manus-storage/async-images/oe1fQLBWykwbkVqW0smO55/image-1.webp",
  blackTee:
    "/manus-storage/async-images/oe1fQLBWykwbkVqW0smO55/image-2.webp",
  whiteTee:
    "/manus-storage/async-images/oe1fQLBWykwbkVqW0smO55/image-3.webp",
  silkBlouse:
    "/manus-storage/async-images/oe1fQLBWykwbkVqW0smO55/image-4.webp",
  turtleneck:
    "/manus-storage/async-images/oe1fQLBWykwbkVqW0smO55/image-5.webp",
  jeans:
    "/manus-storage/async-images/wmARukyw0120eQISlzKFdv/image-1.webp",
  blackTrousers:
    "/manus-storage/async-images/wmARukyw0120eQISlzKFdv/image-2.webp",
  creamTrousers:
    "/manus-storage/async-images/wmARukyw0120eQISlzKFdv/image-3.webp",
  satinSkirt:
    "/manus-storage/async-images/wmARukyw0120eQISlzKFdv/image-4.webp",
  blackDress:
    "/manus-storage/async-images/wmARukyw0120eQISlzKFdv/image-5.webp",
  floralDress:
    "/manus-storage/async-images/cizLGKEdCu1me2x5aCXbbM/image-1.webp",
  kurta:
    "/manus-storage/async-images/cizLGKEdCu1me2x5aCXbbM/image-2.webp",
  saree:
    "/manus-storage/async-images/cizLGKEdCu1me2x5aCXbbM/image-3.webp",
  lehenga:
    "/manus-storage/async-images/cizLGKEdCu1me2x5aCXbbM/image-4.webp",
  salwar:
    neutralProductPlaceholder,
  dupatta:
    "/manus-storage/async-images/Hpftgoc6cLrfHJ3FJ637PR/image-1.webp",
  blazer:
    "/manus-storage/async-images/Hpftgoc6cLrfHJ3FJ637PR/image-2.webp",
  coat:
    neutralProductPlaceholder,
  cardigan:
    neutralProductPlaceholder,
  leatherJacket:
    neutralProductPlaceholder,
  sneakers:
    neutralProductPlaceholder,
  loafers:
    "/manus-storage/async-images/WZz9zVYpBtG4xO9McNQeEL/image-2.webp",
  heels:
    neutralProductPlaceholder,
  sandals:
    neutralProductPlaceholder,
  tote:
    neutralProductPlaceholder,
  clutch:
    neutralProductPlaceholder,
  backpack:
    "/manus-storage/async-images/4TPtEnUJyMa0nbEP99Q1KS/image-2.webp",
  belt:
    "/manus-storage/async-images/4TPtEnUJyMa0nbEP99Q1KS/image-3.webp",
  watch:
    neutralProductPlaceholder,
  jewellery:
    neutralProductPlaceholder,
} as const;

type SeedItem = {
  id: string;
  name: string;
  category: string;
  color: string;
  style: string;
  season: string;
  occasionTags: string[];
  imageUrl: string;
  notes: string;
};

const demoItems: SeedItem[] = [
  {
    id: "demo-white-shirt",
    name: "The crisp white shirt",
    category: "tops",
    color: "Ivory",
    style: "Modern classic",
    season: "All year",
    occasionTags: ["office", "college", "date", "interview"],
    imageUrl: productPhoto.whiteShirt,
    notes: "Breathable ivory poplin button-down with relaxed cuffs and a clean collar.",
  },
  {
    id: "demo-black-tee",
    name: "Black cotton crew tee",
    category: "tops",
    color: "Black",
    style: "Minimal",
    season: "All year",
    occasionTags: ["casual", "college", "travel"],
    imageUrl: productPhoto.blackTee,
    notes: "Mid-weight black cotton crew-neck T-shirt with a straight, easy fit.",
  },
  {
    id: "demo-white-tee",
    name: "Soft white T-shirt",
    category: "tops",
    color: "White",
    style: "Relaxed",
    season: "Spring / summer",
    occasionTags: ["casual", "college", "vacation"],
    imageUrl: productPhoto.whiteTee,
    notes: "Soft white cotton crew-neck tee with a relaxed drape and short sleeves.",
  },
  {
    id: "demo-silk-blouse",
    name: "Champagne silk blouse",
    category: "tops",
    color: "Champagne",
    style: "Elegant",
    season: "All year",
    occasionTags: ["date", "party", "office", "wedding"],
    imageUrl: productPhoto.silkBlouse,
    notes: "Champagne silk blouse with a softly luminous finish and modest long sleeves.",
  },
  {
    id: "demo-black-turtleneck",
    name: "Fine-knit black turtleneck",
    category: "tops",
    color: "Black",
    style: "Quiet classic",
    season: "Fall / winter",
    occasionTags: ["office", "interview", "funeral", "mourning"],
    imageUrl: productPhoto.turtleneck,
    notes: "Fine-gauge black merino turtleneck; understated, warm and easy to layer.",
  },
  {
    id: "demo-straight-jeans",
    name: "Classic straight-leg denim",
    category: "bottoms",
    color: "Mid blue",
    style: "Casual",
    season: "All year",
    occasionTags: ["casual", "college", "vacation", "travel"],
    imageUrl: productPhoto.jeans,
    notes: "Mid-wash mid-rise straight-leg jeans with a classic five-pocket finish.",
  },
  {
    id: "demo-black-trousers",
    name: "Tailored black trousers",
    category: "bottoms",
    color: "Black",
    style: "Tailored",
    season: "All year",
    occasionTags: ["office", "interview", "formal", "funeral", "mourning"],
    imageUrl: productPhoto.blackTrousers,
    notes: "High-rise matte black suiting trousers with a pressed straight leg.",
  },
  {
    id: "demo-cream-trousers",
    name: "Wide-leg cream trousers",
    category: "bottoms",
    color: "Cream",
    style: "Modern classic",
    season: "Spring / summer",
    occasionTags: ["office", "date", "vacation", "college"],
    imageUrl: productPhoto.creamTrousers,
    notes: "Light cream wide-leg trousers with a clean tailored waistband.",
  },
  {
    id: "demo-satin-skirt",
    name: "Rosewood satin midi skirt",
    category: "bottoms",
    color: "Muted rose",
    style: "Romantic",
    season: "All year",
    occasionTags: ["date", "party", "wedding", "festival"],
    imageUrl: productPhoto.satinSkirt,
    notes: "Muted rosewood A-line satin midi skirt with a soft, fluid drape.",
  },
  {
    id: "demo-black-dress",
    name: "Understated black midi dress",
    category: "dresses-one-pieces",
    color: "Black",
    style: "Quiet classic",
    season: "All year",
    occasionTags: ["formal", "office", "funeral", "mourning"],
    imageUrl: productPhoto.blackDress,
    notes: "Simple matte black midi dress with a modest neckline and clean sleeves.",
  },
  {
    id: "demo-floral-dress",
    name: "Garden-print midi dress",
    category: "dresses-one-pieces",
    color: "Ivory / sage",
    style: "Soft romantic",
    season: "Spring / summer",
    occasionTags: ["party", "date", "vacation", "casual"],
    imageUrl: productPhoto.floralDress,
    notes: "Ivory midi dress with a small sage botanical print and an easy A-line shape.",
  },
  {
    id: "demo-kurta",
    name: "Ivory embroidered kurta",
    category: "tops",
    color: "Ivory",
    style: "Traditional",
    season: "All year",
    occasionTags: ["wedding", "festival", "ceremony", "college"],
    imageUrl: productPhoto.kurta,
    notes: "Ivory cotton kurta with restrained tonal embroidery at the neckline and cuffs.",
  },
  {
    id: "demo-saree",
    name: "Rosewood silk saree",
    category: "ethnic-wear",
    color: "Rosewood",
    style: "Festive elegant",
    season: "All year",
    occasionTags: ["wedding", "festival", "ceremony"],
    imageUrl: productPhoto.saree,
    notes: "Rosewood silk saree with a fine gold edge; shown as the single saree textile.",
  },
  {
    id: "demo-lehenga",
    name: "Plum embroidered lehenga set",
    category: "ethnic-wear",
    color: "Deep plum",
    style: "Festive traditional",
    season: "All year",
    occasionTags: ["wedding", "festival", "ceremony"],
    imageUrl: productPhoto.lehenga,
    notes: "One matching deep-plum lehenga set with its own skirt, blouse and dupatta.",
  },
  {
    id: "demo-salwar-suit",
    name: "Sage embroidered salwar suit",
    category: "ethnic-wear",
    color: "Soft sage",
    style: "Traditional",
    season: "All year",
    occasionTags: ["wedding", "festival", "ceremony", "college"],
    imageUrl: productPhoto.salwar,
    notes: "A coordinated sage kurta, matching salwar trousers and dupatta as one owned suit.",
  },
  {
    id: "demo-dupatta",
    name: "Rose organza dupatta",
    category: "ethnic-wear",
    color: "Muted rose",
    style: "Festive accent",
    season: "All year",
    occasionTags: ["wedding", "festival", "ceremony"],
    imageUrl: productPhoto.dupatta,
    notes: "One lightweight rose organza dupatta with a fine, understated border.",
  },
  {
    id: "demo-navy-suit",
    name: "Navy single-breasted blazer",
    category: "layers",
    color: "Navy",
    style: "Formal classic",
    season: "All year",
    occasionTags: ["office", "interview", "formal", "wedding"],
    imageUrl: productPhoto.blazer,
    notes: "A single navy tailored blazer with clean lapels; trousers are not included.",
  },
  {
    id: "demo-camel-coat",
    name: "Camel tailored coat",
    category: "layers",
    color: "Camel",
    style: "Quiet luxury",
    season: "Fall / winter",
    occasionTags: ["office", "date", "vacation", "travel"],
    imageUrl: productPhoto.coat,
    notes: "Long camel wool coat with refined lapels and a clean single-breasted front.",
  },
  {
    id: "demo-cardigan",
    name: "Oatmeal cashmere cardigan",
    category: "layers",
    color: "Oatmeal",
    style: "Soft minimal",
    season: "Fall / winter",
    occasionTags: ["college", "casual", "office"],
    imageUrl: productPhoto.cardigan,
    notes: "Soft oatmeal fine-knit cardigan with a button front and easy layering fit.",
  },
  {
    id: "demo-leather-jacket",
    name: "Black leather jacket",
    category: "layers",
    color: "Black",
    style: "Modern edge",
    season: "Fall / spring",
    occasionTags: ["party", "date", "casual", "college"],
    imageUrl: productPhoto.leatherJacket,
    notes: "Black leather biker jacket with restrained hardware and a compact silhouette.",
  },
  {
    id: "demo-white-sneakers",
    name: "Clean white leather sneakers",
    category: "footwear",
    color: "White",
    style: "Minimal",
    season: "All year",
    occasionTags: ["college", "casual", "vacation", "travel"],
    imageUrl: productPhoto.sneakers,
    notes: "A pair of clean white low-top leather sneakers with a simple lace-up design.",
  },
  {
    id: "demo-loafers",
    name: "Polished espresso loafers",
    category: "footwear",
    color: "Espresso",
    style: "Classic",
    season: "All year",
    occasionTags: ["office", "college", "interview", "formal"],
    imageUrl: productPhoto.loafers,
    notes: "A pair of espresso-brown leather loafers with classic stitching and a low heel.",
  },
  {
    id: "demo-black-heels",
    name: "Black kitten-heel shoes",
    category: "footwear",
    color: "Black",
    style: "Elegant",
    season: "All year",
    occasionTags: ["date", "party", "office", "wedding", "formal"],
    imageUrl: productPhoto.heels,
    notes: "A matching pair of black low kitten-heel shoes with a simple refined shape.",
  },
  {
    id: "demo-sandals",
    name: "Tan leather sandals",
    category: "footwear",
    color: "Tan",
    style: "Relaxed elegant",
    season: "Spring / summer",
    occasionTags: ["vacation", "festival", "casual", "college"],
    imageUrl: productPhoto.sandals,
    notes: "A matching pair of tan leather flat sandals with clean, secure straps.",
  },
  {
    id: "demo-tote",
    name: "Structured cognac tote",
    category: "bags",
    color: "Cognac",
    style: "Everyday polished",
    season: "All year",
    occasionTags: ["office", "college", "casual"],
    imageUrl: productPhoto.tote,
    notes: "One structured cognac leather tote with an open top and clean handles.",
  },
  {
    id: "demo-clutch",
    name: "Muted rose evening clutch",
    category: "bags",
    color: "Rose",
    style: "Occasion",
    season: "All year",
    occasionTags: ["wedding", "party", "date", "festival"],
    imageUrl: productPhoto.clutch,
    notes: "One compact rose evening clutch with a simple closure and no extra contents.",
  },
  {
    id: "demo-backpack",
    name: "Charcoal canvas backpack",
    category: "bags",
    color: "Charcoal",
    style: "Practical casual",
    season: "All year",
    occasionTags: ["college", "casual", "travel", "vacation"],
    imageUrl: productPhoto.backpack,
    notes: "One compact charcoal canvas backpack with visible zip pockets and straps.",
  },
  {
    id: "demo-belt",
    name: "Slim espresso leather belt",
    category: "accessories",
    color: "Espresso",
    style: "Classic",
    season: "All year",
    occasionTags: ["office", "college", "casual"],
    imageUrl: productPhoto.belt,
    notes: "One slim espresso leather belt with an understated brass buckle.",
  },
  {
    id: "demo-watch",
    name: "Gold oval-face watch",
    category: "accessories",
    color: "Gold",
    style: "Refined",
    season: "All year",
    occasionTags: ["office", "date", "wedding", "formal"],
    imageUrl: productPhoto.watch,
    notes: "One refined gold-tone oval-face wristwatch with a slim matching bracelet.",
  },
  {
    id: "demo-gold-jewellery",
    name: "Delicate gold jewellery set",
    category: "accessories",
    color: "Gold",
    style: "Refined",
    season: "All year",
    occasionTags: ["wedding", "date", "party", "festival"],
    imageUrl: productPhoto.jewellery,
    notes: "One matching fine gold-tone necklace and small earring set.",
  },
];

const retiredDemoIds = ["demo-blue-shirt", "demo-cargo-pants", "demo-pleated-skirt"];
const failedDemoPhotoUrls: Record<string, string> = {
  "demo-camel-coat": "/manus-storage/async-images/Hpftgoc6cLrfHJ3FJ637PR/image-3.webp",
  "demo-cardigan": "/manus-storage/async-images/Hpftgoc6cLrfHJ3FJ637PR/image-4.webp",
  "demo-leather-jacket": "/manus-storage/async-images/Hpftgoc6cLrfHJ3FJ637PR/image-5.webp",
  "demo-black-heels": "/manus-storage/async-images/WZz9zVYpBtG4xO9McNQeEL/image-3.webp",
  "demo-sandals": "/manus-storage/async-images/WZz9zVYpBtG4xO9McNQeEL/image-4.webp",
  "demo-tote": "/manus-storage/async-images/WZz9zVYpBtG4xO9McNQeEL/image-5.webp",
  "demo-white-sneakers": "/manus-storage/async-images/WZz9zVYpBtG4xO9McNQeEL/image-1.webp",
  "demo-clutch": "/manus-storage/async-images/4TPtEnUJyMa0nbEP99Q1KS/image-1.webp",
  "demo-watch": "/manus-storage/async-images/4TPtEnUJyMa0nbEP99Q1KS/image-4.webp",
  "demo-gold-jewellery": "/manus-storage/async-images/4TPtEnUJyMa0nbEP99Q1KS/image-5.webp",
  "demo-salwar-suit": "/manus-storage/async-images/cizLGKEdCu1me2x5aCXbbM/image-5.webp",
};
const demoLooks = [
  {
    id: "demo-look-office",
    title: "A considered first impression",
    occasion: "office",
    explanation:
      "A crisp shirt and tailored black trousers make a composed office look. Espresso loafers and the cognac tote keep the finish practical and polished. Demo saved look—not an AI-generated recommendation.",
    itemIds: [
      "demo-white-shirt",
      "demo-black-trousers",
      "demo-loafers",
      "demo-tote",
      "demo-watch",
    ],
    alternatives: [
      {
        itemId: "demo-silk-blouse",
        reason: "A softer top option for a less formal office day.",
      },
    ],
  },
  {
    id: "demo-look-weekend",
    title: "Off-duty, but intentional",
    occasion: "casual",
    explanation:
      "A white cotton tee and straight-leg denim make a comfortable casual base. White sneakers and the oatmeal cardigan are practical demo picks, not generated AI advice.",
    itemIds: [
      "demo-white-tee",
      "demo-straight-jeans",
      "demo-white-sneakers",
      "demo-cardigan",
    ],
    alternatives: [
      {
        itemId: "demo-black-tee",
        reason: "A darker, easy-care top option.",
      },
    ],
  },
];

export async function ensureDemoSeed() {
  const db = await getDb();
  if (!db) throw new Error("Database is not available for the demo seed");
  let [demo] = await db
    .select()
    .from(users)
    .where(eq(users.email, DEMO_EMAIL))
    .limit(1);
  if (!demo) {
    await db.insert(users).values({
      openId: "fitcheck_demo_account",
      name: "Alex Morgan",
      email: DEMO_EMAIL,
      loginMethod: "email-password",
      passwordHash: await hashPassword(DEMO_PASSWORD),
      role: "user",
      lastSignedIn: new Date(),
    });
    [demo] = await db
      .select()
      .from(users)
      .where(eq(users.email, DEMO_EMAIL))
      .limit(1);
  } else if (!demo.passwordHash) {
    await db
      .update(users)
      .set({ passwordHash: await hashPassword(DEMO_PASSWORD), loginMethod: "email-password" })
      .where(eq(users.id, demo.id));
    [demo] = await db
      .select()
      .from(users)
      .where(eq(users.email, DEMO_EMAIL))
      .limit(1);
  }
  if (!demo) throw new Error("Could not initialize demo user");

  // Keep the public demo closet canonical while preserving usage counts and saved user edits.
  const currentLooks = await db
    .select()
    .from(savedLooks)
    .where(eq(savedLooks.userId, demo.id));
  for (const look of currentLooks) {
    const itemIds = look.itemIds.filter(id => !retiredDemoIds.includes(id));
    const alternatives = look.alternatives.filter(
      alternative => !retiredDemoIds.includes(alternative.itemId)
    );
    if (
      itemIds.length !== look.itemIds.length ||
      alternatives.length !== look.alternatives.length
    ) {
      await db
        .update(savedLooks)
        .set({ itemIds, alternatives })
        .where(and(eq(savedLooks.id, look.id), eq(savedLooks.userId, demo.id)));
    }
  }
  await db
    .delete(wardrobeItems)
    .where(
      and(
        eq(wardrobeItems.userId, demo.id),
        inArray(wardrobeItems.id, retiredDemoIds)
      )
    );

  const existingItems = await db
    .select({ id: wardrobeItems.id })
    .from(wardrobeItems)
    .where(eq(wardrobeItems.userId, demo.id));
  const existingItemIds = new Set(existingItems.map(item => item.id));
  const missingItems = demoItems.filter(item => !existingItemIds.has(item.id));
  if (missingItems.length) {
    await db
      .insert(wardrobeItems)
      .ignore()
      .values(
        missingItems.map(item => ({
          ...item,
          userId: demo.id,
          imageKey: null,
          usageCount: 0,
        }))
      );
  }

  // Repair failed generated sample photos only; preserve any image the demo owner later uploads.
  const itemsById = new Map(demoItems.map(item => [item.id, item]));
  for (const [id, failedUrl] of Object.entries(failedDemoPhotoUrls)) {
    const seedItem = itemsById.get(id);
    if (!seedItem) continue;
    await db
      .update(wardrobeItems)
      .set({ imageUrl: seedItem.imageUrl })
      .where(
        and(
          eq(wardrobeItems.userId, demo.id),
          eq(wardrobeItems.id, id),
          eq(wardrobeItems.imageUrl, failedUrl)
        )
      );
  }

  // Generated photos from the original project are not in this staging project's
  // storage. Keep only exact legacy URLs on the demo account from appearing broken
  // or being sent to n8n; do not replace any photo uploaded into this staging app.
  const originalProjectPhotoUrls = Object.values(productPhoto).filter(imageUrl =>
    imageUrl.startsWith("/manus-storage/async-images/")
  );
  if (originalProjectPhotoUrls.length) {
    await db
      .update(wardrobeItems)
      .set({ imageUrl: neutralProductPlaceholder })
      .where(
        and(
          eq(wardrobeItems.userId, demo.id),
          inArray(wardrobeItems.imageUrl, originalProjectPhotoUrls),
          isNull(wardrobeItems.imageKey)
        )
      );
  }

  const existingLooks = new Set(
    currentLooks.map(look => look.id).filter(id => demoLooks.some(seed => seed.id === id))
  );
  const missingLooks = demoLooks.filter(look => !existingLooks.has(look.id));
  if (missingLooks.length) {
    await db
      .insert(savedLooks)
      .values(
        missingLooks.map(look => ({
          ...look,
          userId: demo.id,
          isSeededDemo: true,
        }))
      );
  }
}
