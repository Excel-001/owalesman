export type Statement = { sql: string; args?: (string | number)[] };

// Starter content. Runs once, when the database is first created. After that everything is edited in /admin.
// Names and prices here are placeholders until the real ones are entered.

const SIZES = JSON.stringify(["S", "M", "L", "XL", "2XL", "3XL"]);
const CARE =
  "Dry clean, or hand wash gently in cold water.\nDo not bleach.\nIron on low heat from the reverse side.\nHang to keep the shape of the garment.";

type Seed = [slug: string, name: string, price: number, category: number, collection: number, isNew: 0 | 1, images: number[], short: string, description: string];

const PRODUCTS: Seed[] = [
  ["amber-panel-set", "Amber Panel Set", 120000, 1, 1, 1, [4827, 4826, 4833, 4830],
    "A burnt orange top and trousers with a raised chest panel and fine stitching along the placket and cuffs.",
    "The colour does the talking, so the detail stays quiet: tonal panels, a concealed front and a wide, easy sleeve. Wear it with the matching cap for an occasion, or on its own with loafers."],
  ["azure-trim-set", "Azure Trim Set", 125000, 1, 1, 1, [4812, 4810, 4814, 4813, 4815],
    "Sky blue from neck to hem, with a patterned trim running down the top and on to the trousers.",
    "A single line of print in cream, teal and orange carries the whole outfit. The sleeve is cut wide to the elbow and the trouser falls straight to the shoe."],
  ["chevron-set", "Chevron Set", 115000, 1, 1, 1, [4781, 4780, 4783],
    "Black top and trousers with a deep V of striped trim in green, gold and lilac.",
    "The V sits across the chest and frames the face, which makes this one easy to dress up. The rest is clean black, cut loose through the body."],
  ["mint-print-top", "Mint Print Top", 65000, 2, 1, 1, [4932, 4931],
    "A light mint top with a small all-over print, a notched neckline and side vents.",
    "Made for daytime and warm weather. Shown here with white trousers, which are not included."],
  ["ivory-panel-set", "Ivory Panel Set", 120000, 1, 2, 0, [4820, 4817, 4818],
    "A white top and trousers built from layered panels, with a folded flap at the chest.",
    "All the interest is in the cut: overlapping panels, deep turned cuffs and a straight, longer body. Finish it with the matching cap."],
  ["motif-back-set", "Motif Back Set", 130000, 1, 2, 0, [4829],
    "White from the front, with a green and orange print motif placed on the back.",
    "The surprise is behind you. Printed trim runs down the sleeve and the back carries a single cut-out motif, so each side of the set reads differently."],
  ["noir-textured-set", "Noir Textured Set", 110000, 1, 2, 0, [4837, 4839, 4844, 4841],
    "A short-sleeved black set that mixes smooth and textured fabric, divided by fine stitch detail.",
    "Two blacks in one piece. The panels catch the light differently, and a thin line of stitching marks where they meet."],
  ["cream-drape-set", "Cream Drape Set", 118000, 1, 2, 0, [4847, 4845, 4849],
    "A long-sleeved cream set with an angled panel that falls from the chest.",
    "Our most pared-back piece. Full sleeves, a firm cuff and one asymmetric panel at the front, with a clean back seam."],
];

const FAQS: [string, string][] = [
  ["Are the pieces ready-made or made to order?", "Each piece is sewn after you order, in a standard size or to your own measurements."],
  ["Can you sew to my measurements?", "Yes. On any product page, switch on “Sew to my measurements” and enter them in inches. You can also book a fitting and we will guide you."],
  ["How do I choose a size?", "Our size guide shows how to measure and what each size covers. If you fall between two sizes, take the larger one."],
  ["How do I pay?", "We confirm your order on WhatsApp and arrange payment with you there."],
  ["Can I change my order?", "Contact us as soon as possible. We can usually change an order until the fabric has been cut."],
  ["How do I follow my order?", "Use the Track Order page with your order number and email address."],
];

const SLIDES: [string, string, string, string, string][] = [
  ["New arrival", "Amber Panel Set", "Burnt orange, cut clean and worn loud", "/shop/amber-panel-set", "/hero/4827.webp"],
  ["Matching set", "Azure Trim Set", "One line of print, from neck to hem", "/shop/azure-trim-set", "/hero/4812.webp"],
  ["Matching set", "Chevron Set", "Black, with colour where it counts", "/shop/chevron-set", "/hero/4781.webp"],
  ["Tops", "Mint Print Top", "Light native wear for warm days", "/shop/mint-print-top", "/hero/4932.webp"],
];

export function seed(): Statement[] {
  const now = new Date().toISOString();
  const out: Statement[] = [
    { sql: `INSERT INTO categories (id, slug, name, sort) VALUES (1, 'matching-sets', 'Matching Sets', 1), (2, 'tops', 'Tops', 2)` },
    { sql: `INSERT INTO collections (id, slug, name, show_home, sort) VALUES (1, 'in-colour', 'In Colour', 1, 1), (2, 'black-and-white', 'Black & White', 1, 2)` },
  ];
  PRODUCTS.forEach(([slug, name, price, category, collection, isNew, images, short, description], i) =>
    out.push({
      sql: `INSERT INTO products (slug, name, price, category_id, collection_id, new_arrival, images, short, description, care, sizes, sort, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      args: [slug, name, price, category, collection, isNew, JSON.stringify(images.map((n) => `/products/${n}.webp`)), short, description, CARE, SIZES, i, now],
    }),
  );
  FAQS.forEach(([q, a], i) => out.push({ sql: "INSERT INTO faqs (question, answer, sort) VALUES (?,?,?)", args: [q, a, i] }));
  SLIDES.forEach((s, i) => out.push({ sql: "INSERT INTO slides (eyebrow, title, sub, href, image, sort) VALUES (?,?,?,?,?,?)", args: [...s, i] }));
  return out;
}
