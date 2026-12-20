import type { StoreSettingsData } from "./schema";

export const defaultSettings: StoreSettingsData = {
  heroVideoUrl: "/videos/pickle-making.mp4",
  heroImageUrl: "/images/hero-kitchen.jpg",
  heroEyebrow: "Handmade in Andhra · Since our grandmothers' kitchens",
  heroTitle: "Heritage you can taste, one jar at a time.",
  heroSubtitle:
    "Sun-cured pickles, stone-ground karam podis and festive sweets — made in small batches with cold-pressed oils and recipes passed down three generations.",
  announcements: [
    "Free shipping on orders above ₹999",
    "Cash on Delivery available across India",
    "New here? Use code WELCOME10 for 10% off your first order",
    "Spin the Heritage Wheel daily for surprise coupons",
  ],
  freeShippingThreshold: 999,
  shippingFee: 79,
  codEnabled: true,
  codFee: 0,
  whatsappNumber: "919492715045",
  supportEmail: "orders@flavoursofheritage.com",
  supportPhone: "+91 94927 15045",
  instagramUrl: "",
};

export type SeedCategory = { slug: string; name: string; description: string; image: string; sortOrder: number };

export const seedCategories: SeedCategory[] = [
  { slug: "veg-pickles", name: "Veg Pickles", description: "Sun-cured Andhra classics — avakaya, gongura and more.", image: "/images/products/mango-pickle.jpg", sortOrder: 1 },
  { slug: "non-veg-pickles", name: "Non-Veg Pickles", description: "Slow-cooked chicken and prawn pickles in fiery masala.", image: "/images/products/chicken-pickle-bone.webp", sortOrder: 2 },
  { slug: "karam-podis", name: "Karam Podis", description: "Stone-ground podis for idli, dosa and hot rice with ghee.", image: "/images/products/kandhi-karam.jpg", sortOrder: 3 },
  { slug: "spice-powders", name: "Spice Powders & Masalas", description: "Sambar, rasam and Guntur chilli — freshly roasted and ground.", image: "/images/products/sambar-powder.jpg", sortOrder: 4 },
  { slug: "sweets", name: "Sweets", description: "Ariselu, gavvalu and festive treats made with jaggery and ghee.", image: "/images/products/ariselu.jpg", sortOrder: 5 },
  { slug: "kharas", name: "Kharas & Snacks", description: "Crunchy karappusa, boondhi and chekkalu for tea time.", image: "/images/categories/kharas-snacks.webp", sortOrder: 6 },
];

type Tier = [number, number, number];
const TIERS: Record<string, Tier> = {
  "veg-pickles": [199, 379, 729],
  "non-veg-pickles": [399, 769, 1499],
  "karam-podis": [210, 400, 780],
  "spice-powders": [160, 300, 580],
  sweets: [180, 340, 650],
  kharas: [150, 280, 540],
};

const CARE: Record<string, { shelfLife: string; storage: string }> = {
  "veg-pickles": { shelfLife: "6 months from packing", storage: "Keep the oil layer above the pickle. Always use a dry spoon; refrigerate after opening in hot weather." },
  "non-veg-pickles": { shelfLife: "3 months from packing", storage: "Refrigerate after opening. Use a clean, dry spoon and keep the jar tightly closed." },
  "karam-podis": { shelfLife: "4 months from packing", storage: "Store in an airtight container away from moisture and direct sunlight." },
  "spice-powders": { shelfLife: "6 months from packing", storage: "Store airtight in a cool, dry place. Avoid wet spoons." },
  sweets: { shelfLife: "3–4 weeks from packing", storage: "Store in an airtight box at room temperature, away from humidity." },
  kharas: { shelfLife: "4–6 weeks from packing", storage: "Reseal tightly after opening to keep them crisp." },
};

export type SeedProduct = {
  slug: string;
  name: string;
  teluguName: string;
  category: string;
  images: string[];
  short: string;
  description: string;
  ingredients: string;
  spiceLevel: number;
  tags: string[];
  featured?: boolean;
  bestseller?: boolean;
  newArrival?: boolean;
  popularity: number;
  rating?: number;
  reviewCount?: number;
};

const img = (f: string) => `/images/products/${f}`;

export const seedProducts: SeedProduct[] = [
  // Veg pickles
  { slug: "mango-pickle", name: "Avakaya Mango Pickle", teluguName: "ఆవకాయ", category: "veg-pickles", images: [img("mango-pickle.jpg"), img("lemon-pickle-2.jpg")], short: "The king of Andhra pickles — raw mango, mustard and Guntur chilli.", description: "Cut from firm summer mangoes, tossed with freshly pounded mustard, Guntur chilli and cold-pressed gingelly oil, then cured for weeks in ceramic jaadis exactly the way our ammamma did.", ingredients: "Raw mango, Guntur red chilli powder, mustard powder, gingelly (sesame) oil, salt, fenugreek, garlic", spiceLevel: 4, tags: ["avakaya", "mango", "classic", "summer"], featured: true, bestseller: true, popularity: 98, rating: 49, reviewCount: 214 },
  { slug: "gongura-pickle", name: "Gongura Pickle", teluguName: "గోంగూర పచ్చడి", category: "veg-pickles", images: [img("gongura-pickle.jpg")], short: "Tangy sorrel leaves slow-cooked with garlic and red chilli.", description: "Andhra's pride. Fresh gongura leaves are sautéed until deep and jammy, then pounded with roasted red chillies and tempered with garlic and mustard.", ingredients: "Gongura (sorrel) leaves, red chilli, garlic, gingelly oil, mustard, fenugreek, salt", spiceLevel: 4, tags: ["gongura", "sorrel", "tangy", "classic"], featured: true, bestseller: true, popularity: 95, rating: 49, reviewCount: 188 },
  { slug: "pandumirchi-gongura-pickle", name: "Pandumirchi Gongura Pickle", teluguName: "పండుమిర్చి గోంగూర", category: "veg-pickles", images: [img("pandumirchi-gongura-pickle.webp")], short: "Ripe red chillies meet tangy gongura in one bold jar.", description: "Ripened red chillies ground with gongura for a deep, smoky, sour heat. A favourite with hot rice and a spoon of ghee.", ingredients: "Ripe red chillies, gongura leaves, tamarind, garlic, gingelly oil, salt", spiceLevel: 5, tags: ["gongura", "red chilli", "fiery"], featured: true, popularity: 84 },
  { slug: "tomato-pickle", name: "Tomato Pickle", teluguName: "టమాటా పచ్చడి", category: "veg-pickles", images: [img("tomato-pickle.jpg"), img("tomato-pickle-2.webp")], short: "Sun-ripened tomatoes cooked down with tamarind and spice.", description: "Country tomatoes simmered slowly with tamarind and chilli until thick, then finished with a crackling mustard tadka.", ingredients: "Tomato, tamarind, red chilli powder, gingelly oil, garlic, mustard, fenugreek, salt", spiceLevel: 3, tags: ["tomato", "tangy", "kids favourite"], popularity: 80 },
  { slug: "lemon-pickle", name: "Nimmakaya Lemon Pickle", teluguName: "నిమ్మకాయ", category: "veg-pickles", images: [img("lemon-pickle.jpg"), img("lemon-pickle-2.jpg")], short: "Juicy country lemons, sun-cured until meltingly soft.", description: "Thin-skinned country lemons cured in salt and turmeric under the sun, then spiced with chilli and fenugreek.", ingredients: "Lemon, salt, red chilli powder, turmeric, fenugreek, gingelly oil", spiceLevel: 3, tags: ["lemon", "sun-cured"], popularity: 70 },
  { slug: "allam-ginger-pickle", name: "Allam Ginger Pickle", teluguName: "అల్లం పచ్చడి", category: "veg-pickles", images: [img("allam-ginger-pickle.png")], short: "Sweet-sour ginger and jaggery pickle — perfect with pesarattu.", description: "Fresh ginger ground with tamarind, jaggery and red chilli — the classic partner for pesarattu and upma.", ingredients: "Ginger, tamarind, jaggery, red chilli, gingelly oil, mustard, salt", spiceLevel: 3, tags: ["ginger", "sweet & sour", "breakfast"], featured: true, popularity: 78 },
  { slug: "usirikaya-pickle", name: "Usirikaya Amla Pickle", teluguName: "ఉసిరికాయ", category: "veg-pickles", images: [img("usirikaya-pickle.webp")], short: "Vitamin-rich gooseberries in a gently spiced oil.", description: "Whole Indian gooseberries steamed and steeped in spiced oil — tart, bright and wonderfully wholesome.", ingredients: "Amla (gooseberry), red chilli powder, mustard, fenugreek, gingelly oil, salt", spiceLevel: 3, tags: ["amla", "gooseberry", "healthy"], newArrival: true, popularity: 62 },
  { slug: "cauliflower-pickle", name: "Cauliflower Pickle", teluguName: "కాలీఫ్లవర్", category: "veg-pickles", images: [img("cauliflower-pickle.webp")], short: "Crunchy florets in a bright mustard-chilli masala.", description: "Fresh florets blanched and tossed in mustard and chilli for a crunchy winter favourite.", ingredients: "Cauliflower, red chilli powder, mustard, gingelly oil, garlic, salt", spiceLevel: 3, tags: ["cauliflower", "winter"], newArrival: true, popularity: 55 },
  { slug: "cabbage-pickle", name: "Cabbage Pickle", teluguName: "క్యాబేజీ పచ్చడి", category: "veg-pickles", images: [img("cabbage-pickle.jpg")], short: "A light, crunchy everyday pickle.", description: "Shredded cabbage with red chilli and mustard — a quick, crunchy pickle for everyday meals.", ingredients: "Cabbage, red chilli, mustard, gingelly oil, salt", spiceLevel: 2, tags: ["cabbage", "everyday"], popularity: 45 },
  { slug: "kothimeera-pickle", name: "Kothimeera Coriander Pickle", teluguName: "కొత్తిమీర పచ్చడి", category: "veg-pickles", images: [img("kothimeera-pickle.jpg")], short: "Fragrant coriander ground with tamarind and green chilli.", description: "Bunches of fresh coriander ground with tamarind and chilli into a fragrant, herby pickle.", ingredients: "Coriander leaves, tamarind, red chilli, garlic, gingelly oil, salt", spiceLevel: 3, tags: ["coriander", "herby"], newArrival: true, popularity: 50 },
  { slug: "kandha-yam-pickle", name: "Kandha Yam Pickle", teluguName: "కంద పచ్చడి", category: "veg-pickles", images: [img("kandha-yam-pickle.webp")], short: "Elephant-foot yam, fried and pickled the Godavari way.", description: "Cubes of yam fried until golden and pickled in a mustard-chilli masala — a Godavari district specialty.", ingredients: "Elephant foot yam, red chilli, mustard, tamarind, gingelly oil, salt", spiceLevel: 3, tags: ["yam", "godavari"], popularity: 40 },
  { slug: "pandumirchi-pickle", name: "Pandumirchi Red Chilli Pickle", teluguName: "పండుమిర్చి పచ్చడి", category: "veg-pickles", images: [img("pandumirchi-pickle.jpg")], short: "Ripe Guntur chillies pounded with tamarind and garlic.", description: "Ripe red chillies from Guntur pounded with tamarind and garlic — for those who like it seriously hot.", ingredients: "Ripe red chillies, tamarind, garlic, fenugreek, gingelly oil, salt", spiceLevel: 5, tags: ["red chilli", "fiery", "guntur"], popularity: 60 },
  // Non-veg pickles
  { slug: "chicken-pickle-bone", name: "Chicken Pickle (Bone-in)", teluguName: "కోడి పచ్చడి", category: "non-veg-pickles", images: [img("chicken-pickle-bone.webp")], short: "Country-style chicken slow-cooked in fiery Andhra masala.", description: "Tender bone-in chicken marinated overnight, fried in small batches and steeped in a garlicky chilli masala. Rich, robust and deeply spiced.", ingredients: "Chicken, red chilli powder, ginger-garlic, garam masala, lemon juice, groundnut oil, salt", spiceLevel: 4, tags: ["chicken", "non-veg", "bestseller"], featured: true, bestseller: true, popularity: 96, rating: 48, reviewCount: 162 },
  { slug: "chicken-pickle-boneless", name: "Chicken Pickle (Boneless)", teluguName: "బోన్‌లెస్ కోడి పచ్చడి", category: "non-veg-pickles", images: [img("chicken-pickle-boneless.jpeg")], short: "Boneless chunks, all the flavour — easy for lunch boxes.", description: "Juicy boneless chicken pieces fried crisp and pickled in our house masala with curry leaves.", ingredients: "Boneless chicken, red chilli powder, ginger-garlic, spices, curry leaves, lemon, groundnut oil, salt", spiceLevel: 4, tags: ["chicken", "boneless", "non-veg"], bestseller: true, popularity: 90 },
  { slug: "prawns-pickle", name: "Prawns Pickle", teluguName: "రొయ్యల పచ్చడి", category: "non-veg-pickles", images: [img("prawns-pickle.jpg")], short: "Coastal prawns roasted and pickled with garlic and chilli.", description: "Fresh coastal prawns cleaned by hand, roasted crisp and pickled with garlic, chilli and a squeeze of lemon.", ingredients: "Prawns, red chilli powder, garlic, ginger, spices, lemon, groundnut oil, salt", spiceLevel: 4, tags: ["prawns", "seafood", "coastal"], featured: true, newArrival: true, popularity: 82 },
  // Karam podis
  { slug: "nalla-karam", name: "Nalla Karam Podi", teluguName: "నల్ల కారం", category: "karam-podis", images: [img("nalla-karam.png")], short: "The smoky black podi of Guntur — with idli, dosa or rice.", description: "Roasted red chillies, urad dal, tamarind and garlic ground coarse on stone for a deep, smoky podi.", ingredients: "Red chillies, urad dal, tamarind, garlic, cumin, coriander seeds, salt", spiceLevel: 4, tags: ["podi", "guntur", "idli"], featured: true, bestseller: true, popularity: 92, rating: 49, reviewCount: 131 },
  { slug: "kandhi-karam", name: "Kandhi Karam Podi", teluguName: "కంది కారం", category: "karam-podis", images: [img("kandhi-karam.jpg")], short: "Roasted toor dal podi — best with hot rice and ghee.", description: "Golden-roasted toor dal with chilli and cumin, ground into the comforting 'gun powder' every Telugu household loves.", ingredients: "Toor dal, chana dal, red chillies, cumin, garlic, salt", spiceLevel: 3, tags: ["podi", "dal", "rice"], popularity: 75 },
  { slug: "karivepaku-karam", name: "Karivepaku Curry Leaf Podi", teluguName: "కరివేపాకు కారం", category: "karam-podis", images: [img("karivepaku-karam.jpg")], short: "Iron-rich curry leaves roasted crisp with lentils.", description: "Handfuls of fresh curry leaves dry-roasted with lentils and chilli — aromatic, earthy and nourishing.", ingredients: "Curry leaves, urad dal, chana dal, red chillies, tamarind, garlic, salt", spiceLevel: 3, tags: ["curry leaf", "podi", "healthy"], bestseller: true, popularity: 85 },
  { slug: "kobbari-karam", name: "Kobbari Coconut Karam", teluguName: "కొబ్బరి కారం", category: "karam-podis", images: [img("kobbari-karam.jpg")], short: "Dry coconut, garlic and chilli — a rustic Konaseema podi.", description: "Dry coconut roasted with garlic and red chilli — a nutty, rustic podi from the Konaseema delta.", ingredients: "Dry coconut, red chillies, garlic, cumin, salt", spiceLevel: 3, tags: ["coconut", "podi"], popularity: 64 },
  { slug: "kakarakaya-karam", name: "Kakarakaya Bitter Gourd Karam", teluguName: "కాకరకాయ కారం", category: "karam-podis", images: [img("kakarakaya-karam.webp")], short: "Crisp-fried bitter gourd with roasted spices.", description: "Thin slices of bitter gourd fried crisp and tossed with roasted spice powder — crunchy and mildly bitter.", ingredients: "Bitter gourd, red chilli, garlic, cumin, peanuts, oil, salt", spiceLevel: 3, tags: ["bitter gourd", "podi", "crunchy"], popularity: 48 },
  { slug: "palli-karam", name: "Palli Peanut Karam", teluguName: "పల్లి కారం", category: "karam-podis", images: [img("palli-karam.jpg")], short: "Roasted peanuts, garlic and chilli — a nutty favourite.", description: "Roasted groundnuts pounded with garlic and chilli for a nutty podi that pairs with everything.", ingredients: "Peanuts, red chillies, garlic, cumin, salt", spiceLevel: 2, tags: ["peanut", "podi", "kids"], popularity: 66 },
  { slug: "nuvvula-karam", name: "Nuvvula Sesame Karam", teluguName: "నువ్వుల కారం", category: "karam-podis", images: [img("nuvvula-karam.jpeg")], short: "Toasted sesame podi, rich in calcium and flavour.", description: "Toasted white sesame with chilli and garlic — fragrant, nutty and wonderful with ghee rice.", ingredients: "Sesame seeds, red chillies, garlic, cumin, salt", spiceLevel: 2, tags: ["sesame", "podi"], newArrival: true, popularity: 52 },
  { slug: "kothimeera-karam", name: "Kothimeera Coriander Karam", teluguName: "కొత్తిమీర కారం", category: "karam-podis", images: ["/images/editorial/spice-bowl.jpg"], short: "Coriander seed podi with a bright, citrusy warmth.", description: "Roasted coriander seeds, chilli and lentils ground fine for a fragrant everyday podi.", ingredients: "Coriander seeds, urad dal, red chillies, tamarind, salt", spiceLevel: 2, tags: ["coriander", "podi"], popularity: 38 },
  // Spice powders
  { slug: "sambar-powder", name: "Sambar Powder", teluguName: "సాంబార్ పొడి", category: "spice-powders", images: [img("sambar-powder.jpg")], short: "Small-batch roasted sambar masala with a warm aroma.", description: "Coriander, chilli, lentils and fenugreek, each roasted separately and blended for a balanced, aromatic sambar.", ingredients: "Coriander seeds, red chillies, chana dal, toor dal, fenugreek, cumin, pepper, turmeric, curry leaves", spiceLevel: 2, tags: ["masala", "sambar"], bestseller: true, popularity: 74 },
  { slug: "rasam-powder", name: "Rasam Powder", teluguName: "రసం పొడి", category: "spice-powders", images: [img("rasam-powder.jpg")], short: "Peppery rasam masala for soul-warming chaaru.", description: "Black pepper, cumin and coriander roasted and ground for a peppery, comforting rasam.", ingredients: "Coriander seeds, black pepper, cumin, red chillies, toor dal, curry leaves, turmeric", spiceLevel: 2, tags: ["masala", "rasam"], popularity: 58 },
  { slug: "guntur-chilli-powder", name: "Guntur Chilli Powder", teluguName: "గుంటూరు కారం", category: "spice-powders", images: [img("guntur-chilli-powder.jpg")], short: "Pure, sun-dried Guntur chillies, stone-ground.", description: "Sun-dried Guntur chillies, de-stemmed by hand and ground fresh. Pure heat, gorgeous colour, nothing added.", ingredients: "Guntur red chillies", spiceLevel: 5, tags: ["chilli", "guntur", "pure"], popularity: 68 },
  // Sweets
  { slug: "ariselu", name: "Bellam Ariselu", teluguName: "అరిసెలు", category: "sweets", images: [img("ariselu.jpg"), img("ariselu-2.jpg")], short: "The Sankranti classic — rice flour and jaggery, sesame-studded.", description: "Hand-pounded rice flour folded into melted jaggery, patted thin and fried in pure ghee, then pressed to keep them soft and chewy.", ingredients: "Rice flour, jaggery, sesame seeds, ghee, cardamom", spiceLevel: 0, tags: ["sweet", "sankranti", "festive"], featured: true, bestseller: true, popularity: 88, rating: 49, reviewCount: 97 },
  { slug: "ghee-ariselu", name: "Ghee Ariselu", teluguName: "నెయ్యి అరిసెలు", category: "sweets", images: [img("ghee-ariselu.jpg")], short: "Extra-rich ariselu fried entirely in desi ghee.", description: "Our festive best — ariselu fried entirely in desi ghee for a deeper, nuttier sweetness.", ingredients: "Rice flour, jaggery, desi ghee, sesame, cardamom", spiceLevel: 0, tags: ["sweet", "ghee", "festive"], popularity: 70 },
  { slug: "bellam-gavvalu", name: "Bellam Gavvalu", teluguName: "బెల్లం గవ్వలు", category: "sweets", images: [img("bellam-gavvalu.jpg"), img("karam-gavvalu.webp")], short: "Shell-shaped crunchies glazed in jaggery syrup.", description: "Little shells rolled on a gavvala peeta, fried crisp and coated in a glossy jaggery syrup.", ingredients: "Wheat flour, jaggery, ghee, cardamom", spiceLevel: 0, tags: ["sweet", "crunchy"], popularity: 60 },
  { slug: "kobbari-burelu", name: "Purnam Burelu", teluguName: "పూర్ణం బూరెలు", category: "sweets", images: [img("kobbari-burelu.jpg")], short: "Golden dumplings filled with chana dal and jaggery.", description: "Soft chana-dal and jaggery purnam dipped in a rice-urad batter and fried golden — a festival staple.", ingredients: "Chana dal, jaggery, rice flour, urad dal, coconut, cardamom, oil", spiceLevel: 0, tags: ["sweet", "festive"], popularity: 50 },
  { slug: "chalimidi", name: "Chalimidi", teluguName: "చలిమిడి", category: "sweets", images: [img("chalimidi.jpg")], short: "Rice flour, jaggery and coconut — a temple-style offering.", description: "A traditional naivedyam sweet of rice flour, jaggery and fresh coconut, finished with cashews.", ingredients: "Rice flour, jaggery, coconut, ghee, cashews, cardamom", spiceLevel: 0, tags: ["sweet", "traditional"], popularity: 40 },
  { slug: "palli-chikki", name: "Palli Chikki", teluguName: "పల్లి పట్టి", category: "sweets", images: [img("palli-chikki.jpg"), img("palli-chikki-2.webp")], short: "Roasted peanuts set in crackly jaggery.", description: "Roasted peanuts bound in jaggery caramel — crunchy, wholesome, and gone in minutes.", ingredients: "Peanuts, jaggery, ghee", spiceLevel: 0, tags: ["sweet", "peanut", "kids"], popularity: 58 },
  { slug: "egg-button-biscuits", name: "Egg Button Biscuits", teluguName: "బటన్ బిస్కెట్లు", category: "sweets", images: [img("egg-button-biscuits.jpg")], short: "Nostalgic bakery-style button biscuits.", description: "Light, buttery button biscuits just like the old Iyengar bakery ones — perfect with chai.", ingredients: "Wheat flour, sugar, butter, eggs, milk", spiceLevel: 0, tags: ["bakery", "tea time"], newArrival: true, popularity: 44 },
  // Kharas
  { slug: "karappusa", name: "Karappusa", teluguName: "కారప్పూస", category: "kharas", images: [img("karappusa.webp"), img("karappusa-2.jpg")], short: "Fine, crunchy gram-flour sev with ajwain.", description: "Silky gram-flour dough pressed into fine strands and fried crisp with a hint of ajwain and chilli.", ingredients: "Gram flour, rice flour, ajwain, red chilli, oil, salt", spiceLevel: 2, tags: ["khara", "tea time", "crunchy"], bestseller: true, popularity: 72 },
  { slug: "karam-boondhi", name: "Karam Boondhi", teluguName: "కారం బూంది", category: "kharas", images: [img("karam-boondhi.jpg")], short: "Spicy boondhi tossed with peanuts and curry leaves.", description: "Crisp boondhi pearls tossed with roasted peanuts, cashews, curry leaves and chilli.", ingredients: "Gram flour, peanuts, cashews, curry leaves, red chilli, oil, salt", spiceLevel: 3, tags: ["khara", "boondhi"], popularity: 62 },
  { slug: "chekkalu", name: "Pappu Chekkalu", teluguName: "పప్పు చెక్కలు", category: "kharas", images: [img("chekkalu.jpg")], short: "Crisp rice crackers with chana dal and curry leaves.", description: "Thin rice-flour discs studded with soaked chana dal, curry leaves and green chilli, fried shatteringly crisp.", ingredients: "Rice flour, chana dal, curry leaves, green chilli, sesame, oil, salt", spiceLevel: 2, tags: ["khara", "sankranti"], popularity: 56 },
  { slug: "karam-gavvalu", name: "Karam Gavvalu", teluguName: "కారం గవ్వలు", category: "kharas", images: [img("karam-gavvalu.webp")], short: "The savoury twin of bellam gavvalu — spicy and crunchy.", description: "Shell-shaped crunchies spiced with chilli and ajwain — dangerously snackable.", ingredients: "Wheat flour, rice flour, red chilli, ajwain, oil, salt", spiceLevel: 3, tags: ["khara", "crunchy"], newArrival: true, popularity: 42 },
];

export function variantsFor(slug: string, category: string) {
  const [p250, p500, p1000] = TIERS[category] ?? [199, 379, 729];
  const code = slug
    .split("-")
    .map((s) => s.slice(0, 3).toUpperCase())
    .join("");
  return [
    { label: "250g", weightGrams: 250, price: p250, compareAtPrice: null as number | null, sku: `FOH-${code}-250`, stock: 60, sortOrder: 1 },
    { label: "500g", weightGrams: 500, price: p500, compareAtPrice: Math.round((p250 * 2) / 10) * 10, sku: `FOH-${code}-500`, stock: 40, sortOrder: 2 },
    { label: "1 Kg", weightGrams: 1000, price: p1000, compareAtPrice: Math.round((p250 * 4) / 10) * 10, sku: `FOH-${code}-1000`, stock: 25, sortOrder: 3 },
  ];
}

export function careFor(category: string) {
  return CARE[category] ?? CARE["veg-pickles"];
}

export const seedReviews = [
  { product: null, name: "Lakshmi Prasanna", location: "Hyderabad", rating: 5, comment: "The avakaya tastes exactly like my grandmother's — the mustard punch, the oil, everything. My kids finished half a jar in a week!", featured: true },
  { product: null, name: "Ravi Teja", location: "Bengaluru", rating: 5, comment: "Chicken pickle is the real deal. Proper Andhra heat and generous pieces. Packed beautifully, zero leakage.", featured: true },
  { product: null, name: "Sowmya K.", location: "Chennai", rating: 5, comment: "Nalla karam with hot idli and ghee is my new Sunday ritual. Fresh, smoky and not overly salty.", featured: true },
  { product: null, name: "Anil Kumar", location: "Pune", rating: 4, comment: "Ordered ariselu for Sankranti, they were soft and full of jaggery flavour. Will order the gongura next.", featured: true },
  { product: null, name: "Divya Reddy", location: "Vijayawada", rating: 5, comment: "Even my mother, who makes her own pickles, approved of the gongura. That says everything.", featured: true },
  { product: null, name: "Harsha V.", location: "New Jersey, USA", rating: 5, comment: "Sent a heritage box to my parents in Guntur and they called me just to say how good the karam podis were.", featured: true },
  { product: "mango-pickle", name: "Kiran", location: "Mumbai", rating: 5, comment: "Perfect balance of spice and tang. The mango pieces are firm even after weeks.", featured: false },
  { product: "gongura-pickle", name: "Meera", location: "Delhi", rating: 5, comment: "Authentic gongura — garlicky and sour. Tastes homemade.", featured: false },
  { product: "chicken-pickle-bone", name: "Suresh", location: "Hyderabad", rating: 4, comment: "Very flavourful, a little spicy for my wife but I loved it.", featured: false },
  { product: "nalla-karam", name: "Pavani", location: "Visakhapatnam", rating: 5, comment: "Smells amazing the moment you open the pack.", featured: false },
];

export const seedRecipes = [
  { slug: "avakaya-annam", title: "Avakaya Annam", excerpt: "Hot rice, a spoon of ghee and a generous dollop of avakaya — Andhra's ultimate comfort bowl.", image: img("mango-pickle.jpg"), category: "Rice", prepTime: "5 min", serves: 1, ingredients: ["1 cup hot steamed rice", "2 tbsp Avakaya Mango Pickle with oil", "1 tsp ghee", "Raw onion slices to serve"], steps: ["Spread hot rice on a plate and make a small well.", "Add avakaya along with a little of its oil and the ghee.", "Mix well with your fingers until every grain is coated red.", "Serve with raw onion and a glass of buttermilk."], productSlugs: ["mango-pickle"] },
  { slug: "podi-idli", title: "Ghee Podi Idli", excerpt: "Mini idlis tossed in nalla karam and ghee — the tiffin-centre favourite at home.", image: img("nalla-karam.png"), category: "Breakfast", prepTime: "15 min", serves: 2, ingredients: ["16 mini idlis", "3 tbsp Nalla Karam Podi", "2 tbsp ghee", "Few curry leaves"], steps: ["Steam the mini idlis and let them cool slightly.", "Heat ghee in a pan and crackle the curry leaves.", "Add idlis and sprinkle the podi; toss gently to coat.", "Serve warm with coconut chutney."], productSlugs: ["nalla-karam"] },
  { slug: "gongura-pappu", title: "Gongura Pappu Shortcut", excerpt: "Turn plain toor dal into a tangy Andhra classic with one spoon of gongura pickle.", image: img("gongura-pickle.jpg"), category: "Comfort", prepTime: "25 min", serves: 3, ingredients: ["1/2 cup toor dal", "2 tbsp Gongura Pickle", "1 green chilli", "Tadka: mustard, cumin, garlic, curry leaves"], steps: ["Pressure-cook toor dal with turmeric until soft.", "Mash and stir in the gongura pickle and a little water.", "Simmer for 5 minutes and adjust salt.", "Pour over a garlicky tadka and serve with rice."], productSlugs: ["gongura-pickle"] },
  { slug: "karappusa-chaat", title: "Karappusa Chaat", excerpt: "A crunchy evening chaat with onions, tomato and a squeeze of lemon.", image: img("karappusa.webp"), category: "Snacks", prepTime: "10 min", serves: 2, ingredients: ["1 cup Karappusa", "1 onion, finely chopped", "1 tomato, chopped", "Coriander, lemon, chaat masala"], steps: ["Toss onion, tomato and coriander with lemon and chaat masala.", "Add karappusa just before serving so it stays crisp.", "Top with karam boondhi for extra crunch."], productSlugs: ["karappusa", "karam-boondhi"] },
  { slug: "chicken-pickle-pulao", title: "Chicken Pickle Pulao", excerpt: "A 20-minute one-pot pulao that borrows all its flavour from our chicken pickle.", image: img("chicken-pickle-boneless.jpeg"), category: "Rice", prepTime: "20 min", serves: 2, ingredients: ["1 cup basmati rice", "4 tbsp Chicken Pickle (Boneless)", "1 onion, sliced", "Mint and coriander"], steps: ["Sauté the onion until golden.", "Add rinsed rice and 2 cups water; cook until done.", "Fold in the chicken pickle gently and rest for 5 minutes.", "Garnish with mint and serve with raita."], productSlugs: ["chicken-pickle-boneless"] },
  { slug: "rasam-rice", title: "Miriyala Rasam Rice", excerpt: "Peppery rasam over hot rice — the cure for rainy days and colds.", image: img("rasam-powder.jpg"), category: "Comfort", prepTime: "20 min", serves: 3, ingredients: ["1 lemon-sized ball of tamarind", "2 tomatoes", "2 tsp Rasam Powder", "Tadka: ghee, mustard, garlic, curry leaves"], steps: ["Boil tomatoes in tamarind water with salt and turmeric.", "Add rasam powder and simmer until frothy — do not boil hard.", "Temper with ghee, mustard, crushed garlic and curry leaves.", "Serve piping hot over rice with appadam."], productSlugs: ["rasam-powder"] },
];

export const seedCoupons = [
  { code: "WELCOME10", description: "10% off your first order", type: "percent" as const, value: 10, minOrder: 499, maxDiscount: 300, spinEligible: false, spinLabel: "", spinWeight: 1 },
  { code: "HERITAGE150", description: "Flat ₹150 off on orders above ₹1,499", type: "flat" as const, value: 150, minOrder: 1499, maxDiscount: null, spinEligible: false, spinLabel: "", spinWeight: 1 },
  { code: "SPIN5", description: "Spin & Win: 5% off", type: "percent" as const, value: 5, minOrder: 0, maxDiscount: 200, spinEligible: true, spinLabel: "5% OFF", spinWeight: 5 },
  { code: "SPIN10", description: "Spin & Win: 10% off above ₹599", type: "percent" as const, value: 10, minOrder: 599, maxDiscount: 250, spinEligible: true, spinLabel: "10% OFF", spinWeight: 3 },
  { code: "FLAT50", description: "Spin & Win: ₹50 off above ₹499", type: "flat" as const, value: 50, minOrder: 499, maxDiscount: null, spinEligible: true, spinLabel: "₹50 OFF", spinWeight: 4 },
  { code: "FLAT100", description: "Spin & Win: ₹100 off above ₹999", type: "flat" as const, value: 100, minOrder: 999, maxDiscount: null, spinEligible: true, spinLabel: "₹100 OFF", spinWeight: 2 },
  { code: "FREEDEL", description: "Spin & Win: free delivery (₹79 off)", type: "flat" as const, value: 79, minOrder: 399, maxDiscount: null, spinEligible: true, spinLabel: "FREE SHIP", spinWeight: 3 },
  { code: "SPIN15", description: "Spin & Win jackpot: 15% off above ₹799", type: "percent" as const, value: 15, minOrder: 799, maxDiscount: 400, spinEligible: true, spinLabel: "15% OFF", spinWeight: 1 },
];
