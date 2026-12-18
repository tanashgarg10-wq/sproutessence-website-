export type ProductCategory = "fresh" | "mix" | "grow-kit" | "grow-rack";
export type StockState = "in-stock" | "low-stock" | "out-of-stock" | "coming-soon";

export type Product = {
  id: string;
  slug: string;
  name: string;
  actualProduct: string;
  category: ProductCategory;
  description: string;
  shortDescription: string;
  flavour: string[];
  usageIdeas: string[];
  ingredients: string[];
  image: string;
  gallery: string[];
  price: number;
  pricePrefix?: string;
  weight?: string;
  size?: string;
  variant?: string;
  stock: StockState;
  featured: boolean;
  quantityAvailable: number | null;
  tags: string[];
  care: string;
  benefitsCopy: string;
  whyCombined?: string;
  rackSpecifications?: {
    trayCapacity: number;
    dimensions?: string;
    materials?: string;
    growLight?: string;
    assembly?: string;
    whatsIncluded?: string[];
    delivery?: string;
  };
};

const freshCare = "Keep refrigerated. For best texture, keep dry and rinse gently just before use.";
const mixCare = "Refrigerate promptly, keep dry, and use clean utensils. Rinse gently just before serving.";
const catalogueGallery = [
  "/images/catalog/microgreens-closeup.webp",
  "/images/catalog/microgreens-serving-bowl.webp",
  "/images/catalog/microgreens-growing-tray.webp",
  "/images/catalog/microgreens-harvested-flatlay.webp",
];

export const products: Product[] = [
  {
    id: "fresh-sunflower", slug: "sunburst-sunshine", name: "Sunburst Sunshine", actualProduct: "Sunflower Microgreens", category: "fresh",
    description: "Substantial, crunchy microgreens with a mellow nutty finish—an easy everyday green for bowls, wraps and sandwiches.", shortDescription: "Buttery crunch with a naturally nutty finish.",
    flavour: ["Buttery", "Crunchy", "Nutty"], usageIdeas: ["Salads", "Sandwiches", "Wraps", "Grain bowls"], ingredients: [], image: "/images/products/sunburst-sunshine.webp", gallery: [], price: 199, weight: "Fresh pack", stock: "in-stock", featured: true, quantityAvailable: 24, tags: ["crunchy", "family favourite"], care: freshCare, benefitsCopy: "A crisp, satisfying way to add plant variety and texture to everyday meals."
  },
  {
    id: "fresh-pea", slug: "pea-pop-splash", name: "Pea Pop Splash", actualProduct: "Green Pea Shoots", category: "fresh",
    description: "Tender pea shoots with curling tendrils and a sweet, garden-fresh bite that works beautifully raw or lightly tossed through warm dishes.", shortDescription: "Sweet, crisp and juicy pea shoots.",
    flavour: ["Sweet", "Crisp", "Juicy"], usageIdeas: ["Wraps", "Sandwiches", "Noodles", "Stir-fries", "Grain salads"], ingredients: [], image: "/images/products/pea-pop-splash.webp", gallery: [], price: 199, weight: "Fresh pack", stock: "in-stock", featured: true, quantityAvailable: 18, tags: ["sweet", "tendrils"], care: freshCare, benefitsCopy: "Adds fresh flavour, gentle sweetness and a crisp finish to fast meals."
  },
  {
    id: "fresh-purple-radish", slug: "berry-blaze", name: "Berry Blaze", actualProduct: "Purple Radish Microgreens", category: "fresh",
    description: "Peppery radish flavour, crisp leaves and vivid purple stems that bring both lift and colour to savoury dishes.", shortDescription: "Peppery crunch with jewel-purple stems.",
    flavour: ["Peppery", "Colourful", "Crisp"], usageIdeas: ["Tacos", "Soups", "Salads", "Savoury dishes", "Plating"], ingredients: [], image: "/images/products/berry-blaze.webp", gallery: [], price: 199, weight: "Fresh pack", stock: "in-stock", featured: true, quantityAvailable: 20, tags: ["peppery", "colourful"], care: freshCare, benefitsCopy: "A bright, peppery accent for colourful everyday eating and refined plating."
  },
  {
    id: "fresh-white-radish", slug: "citrus-cloud", name: "Citrus Cloud", actualProduct: "White Radish Microgreens", category: "fresh",
    description: "Clean, lightly peppery microgreens with pale stems and a fresh crunch that slips easily into familiar meals.", shortDescription: "Clean, crisp and lightly peppery.",
    flavour: ["Crisp", "Lightly peppery", "Fresh"], usageIdeas: ["Salads", "Bowls", "Sandwiches", "Dressings"], ingredients: [], image: "/images/products/citrus-cloud.webp", gallery: [], price: 199, weight: "Fresh pack", stock: "in-stock", featured: false, quantityAvailable: 16, tags: ["peppery", "fresh"], care: freshCare, benefitsCopy: "An easy way to add crunch and fresh radish character without heaviness."
  },
  {
    id: "fresh-methi", slug: "mango-methi-twist", name: "Mango Methi Twist", actualProduct: "Methi / Fenugreek Microgreens", category: "fresh",
    description: "Young methi greens with a familiar earthy character and gentle sweetness, grown for contemporary Indian kitchens.", shortDescription: "Earthy methi character with gentle sweetness.",
    flavour: ["Earthy", "Gently sweet"], usageIdeas: ["Dals", "Curries", "Rice bowls", "Wraps"], ingredients: [], image: "/images/products/mango-methi-twist.webp", gallery: [], price: 199, weight: "Fresh pack", stock: "in-stock", featured: false, quantityAvailable: 14, tags: ["Indian kitchen", "earthy"], care: freshCare, benefitsCopy: "Fresh methi character in a tender, versatile form for everyday cooking."
  },
  {
    id: "fresh-beet", slug: "berry-beet-boom", name: "Berry Beet Boom", actualProduct: "Beetroot Microgreens", category: "fresh",
    description: "Jewel-toned microgreens with ruby stems, tender leaves and a gently sweet-earthy profile made for colourful plates.", shortDescription: "Sweet-earthy flavour and ruby colour.",
    flavour: ["Sweet-earthy", "Colourful", "Jewel-toned"], usageIdeas: ["Salads", "Hummus", "Mezze", "Wraps"], ingredients: [], image: "/images/products/berry-beet-boom.webp", gallery: [], price: 199, weight: "Fresh pack", stock: "in-stock", featured: true, quantityAvailable: 12, tags: ["ruby", "plating"], care: freshCare, benefitsCopy: "Brings colour, plant variety and a delicate earthy note to the plate."
  },
  {
    id: "fresh-wheatgrass", slug: "lime-lift", name: "Lime Lift", actualProduct: "Wheatgrass", category: "fresh",
    description: "Fresh-cut young wheatgrass with a clean, grassy profile for customers who enjoy blending or pressing their greens.", shortDescription: "Fresh young wheatgrass for shots and blends.",
    flavour: ["Fresh", "Grassy"], usageIdeas: ["Wheatgrass shots", "Juices", "Smoothies"], ingredients: [], image: "/images/products/lime-lift.webp", gallery: [], price: 199, weight: "Fresh pack", stock: "in-stock", featured: false, quantityAvailable: 10, tags: ["juicing", "smoothies"], care: freshCare, benefitsCopy: "A fresh green ingredient for your preferred juice or smoothie routine."
  },
  {
    id: "fresh-amaranthus", slug: "ruby-rain", name: "Ruby Rain", actualProduct: "Amaranthus Microgreens", category: "fresh",
    description: "Fine ruby microgreens with delicate leaves and an elegant finish, particularly suited to chef-style plating and composed salads.", shortDescription: "Delicate ruby leaves for elegant plates.",
    flavour: ["Delicate", "Elegant", "Ruby coloured"], usageIdeas: ["Salads", "Premium garnishes", "Chef-style plating"], ingredients: [], image: "/images/products/ruby-rain.webp", gallery: [], price: 199, weight: "Fresh pack", stock: "low-stock", featured: true, quantityAvailable: 6, tags: ["chef garnish", "ruby"], care: freshCare, benefitsCopy: "A refined colour and texture accent for carefully finished dishes."
  },
  {
    id: "fresh-carrot", slug: "tangerine-tango", name: "Tangerine Tango", actualProduct: "Carrot Microgreens", category: "fresh",
    description: "Aromatic young carrot greens with a mildly sweet character and delicate texture for soups, salads and grain dishes.", shortDescription: "Mildly sweet, fine and aromatic.",
    flavour: ["Mildly sweet", "Aromatic"], usageIdeas: ["Soups", "Salads", "Grain bowls", "Roasted dishes"], ingredients: [], image: "/images/products/tangerine-tango.webp", gallery: [], price: 199, weight: "Fresh pack", stock: "in-stock", featured: false, quantityAvailable: 11, tags: ["aromatic", "delicate"], care: freshCare, benefitsCopy: "Aromatic freshness and fine texture for both everyday and composed dishes."
  },
  {
    id: "mix-heart", slug: "heart-health-mix", name: "Heart Health Mix", actualProduct: "Curated Microgreen Mix", category: "mix",
    description: "A colourful, balanced combination with nutty sunflower, tender brassica greens and ruby beet accents.", shortDescription: "Nutty, tender and jewel-toned.", flavour: ["Nutty", "Fresh", "Gently earthy"],
    usageIdeas: ["Salad toppers", "Breakfast plates", "Wraps", "Grain bowls"], ingredients: ["Broccoli", "Beetroot", "Sunflower", "Pak Choy"], image: "/images/products/heart-health-mix.webp", gallery: [], price: 199, pricePrefix: "From", weight: "50 g", stock: "in-stock", featured: true, quantityAvailable: 15, tags: ["mix box", "colourful"], care: mixCare, benefitsCopy: "A convenient way to enjoy a varied mix of colours, textures and flavours.", whyCombined: "We combined substantial sunflower leaves with tender brassicas and ruby beet for everyday balance and visual appeal."
  },
  {
    id: "mix-immunity", slug: "immunity-booster-mix", name: "Immunity Booster Mix", actualProduct: "Curated Microgreen Mix", category: "mix",
    description: "A lively mix built around peppery mustard and radish with tender broccoli microgreens.", shortDescription: "Peppery, crisp and lively.", flavour: ["Peppery", "Crisp", "Bright"],
    usageIdeas: ["Soups", "Tacos", "Dals", "Savoury bowls"], ingredients: ["Mustard", "White Radish", "Purple Radish", "Broccoli"], image: "/images/products/immunity-booster-mix.webp", gallery: [], price: 199, pricePrefix: "From", weight: "50 g", stock: "in-stock", featured: true, quantityAvailable: 14, tags: ["mix box", "peppery"], care: mixCare, benefitsCopy: "A bold, varied microgreen mix for fresh flavour and colourful meals.", whyCombined: "Mustard and two radish varieties create a clear peppery lift, rounded by tender broccoli microgreens."
  },
  {
    id: "mix-metabolism", slug: "metabolism-boost-mix", name: "Metabolism Boost Mix", actualProduct: "Curated Microgreen Mix", category: "mix",
    description: "Peppery radish and mustard meet earthy methi in a characterful mix for savoury meals.", shortDescription: "Peppery lift with an earthy methi note.", flavour: ["Peppery", "Earthy", "Fresh"],
    usageIdeas: ["Dals", "Curries", "Wraps", "Rice bowls"], ingredients: ["Mustard", "Pink Radish", "White Radish", "Methi"], image: "/images/products/metabolism-boost-mix.webp", gallery: [], price: 199, pricePrefix: "From", weight: "50 g", stock: "in-stock", featured: false, quantityAvailable: 12, tags: ["mix box", "Indian kitchen"], care: mixCare, benefitsCopy: "A convenient mix of contrasting flavours designed for savoury everyday dishes.", whyCombined: "Peppery mustard and radish are balanced with the familiar earthy character of young methi."
  },
  {
    id: "mix-daily", slug: "daily-nutrition-mix", name: "Daily Nutrition Mix", actualProduct: "Curated Microgreen Mix", category: "mix",
    description: "A generous, family-friendly mix of crisp sunflower, sweet pea shoots and tender brassica greens.", shortDescription: "Sweet, crisp and easy to use every day.", flavour: ["Sweet", "Crisp", "Mild"],
    usageIdeas: ["Sandwiches", "Salads", "Breakfasts", "Grain bowls"], ingredients: ["Sunflower", "Pea Shoots", "Broccoli", "Pak Choy"], image: "/images/products/daily-nutrition-mix.webp", gallery: [], price: 199, pricePrefix: "From", weight: "50 g", stock: "in-stock", featured: true, quantityAvailable: 18, tags: ["mix box", "family favourite"], care: mixCare, benefitsCopy: "An approachable mix that makes everyday plant variety feel effortless.", whyCombined: "The substantial crunch of sunflower and sweet pea shoots is softened by tender broccoli and pak choy."
  },
  {
    id: "mix-antioxidant", slug: "antioxidant-glow-mix", name: "Antioxidant Glow Mix", actualProduct: "Curated Microgreen Mix", category: "mix",
    description: "A vivid, chef-friendly combination of ruby beet, purple radish and fresh brassica greens.", shortDescription: "Colourful, crisp and delicately earthy.", flavour: ["Crisp", "Gently earthy", "Peppery"],
    usageIdeas: ["Mezze", "Salads", "Garnishes", "Open sandwiches"], ingredients: ["Beetroot", "Purple Radish", "Broccoli", "Pak Choy"], image: "/images/products/antioxidant-glow-mix.webp", gallery: [], price: 199, pricePrefix: "From", weight: "50 g", stock: "in-stock", featured: true, quantityAvailable: 10, tags: ["mix box", "colourful"], care: mixCare, benefitsCopy: "A vivid mix for adding plant colour, texture and variety to the plate.", whyCombined: "Ruby and purple-stemmed varieties create visual drama, with broccoli and pak choy for tender freshness."
  },
  {
    id: "mix-protein", slug: "protein-power-mix", name: "Protein Power Mix", actualProduct: "Curated Microgreen Mix", category: "mix",
    description: "A substantial mix led by juicy pea shoots and crunchy sunflower with methi and broccoli for contrast.", shortDescription: "Substantial, fresh and gently nutty.", flavour: ["Sweet", "Nutty", "Earthy"],
    usageIdeas: ["Post-workout bowls", "Wraps", "Sandwiches", "Grain salads"], ingredients: ["Pea Shoots", "Sunflower", "Methi", "Broccoli"], image: "/images/products/protein-power-mix.webp", gallery: [], price: 199, pricePrefix: "From", weight: "50 g", stock: "in-stock", featured: false, quantityAvailable: 11, tags: ["mix box", "substantial"], care: mixCare, benefitsCopy: "A satisfying blend of textures for balanced everyday plates.", whyCombined: "Pea shoots and sunflower give the mix body and crunch, balanced by earthy methi and tender broccoli."
  },
  {
    id: "kit-home", slug: "grow-your-own-microgreen-box", name: "Grow Your Own Microgreen Box", actualProduct: "Beginner Microgreen Growing Kit", category: "grow-kit",
    description: "An approachable starting point for discovering the microgreen growing process at home. Final kit contents can be confirmed with SproutEssence® before dispatch.", shortDescription: "A beginner-friendly way to grow fresh microgreens at home.", flavour: [], usageIdeas: ["Home learning", "Kitchen growing", "Family activity"], ingredients: [], image: "/images/products/grow-your-own-box.webp", gallery: [], price: 149, pricePrefix: "From", size: "Starter format", stock: "in-stock", featured: true, quantityAvailable: 20, tags: ["grow at home", "beginner"], care: "Place in the recommended growing area, follow the supplied guidance, and confirm crop-specific watering and light needs with SproutEssence®.", benefitsCopy: "Learn the simple seed-to-harvest rhythm and enjoy the satisfaction of growing at home."
  },
  {
    id: "rack-2", slug: "2-tray-professional-grow-rack", name: "2-Tray Professional Grow Rack", actualProduct: "Compact Indoor Growing Station", category: "grow-rack",
    description: "A compact, single-level professional growing station designed to keep two microgreen trays and dedicated grow lighting together in one organised footprint.", shortDescription: "One single-level station for 2 grow trays.", flavour: [], usageIdeas: ["Serious home growers", "Chefs", "Microgreen enthusiasts", "Small-scale regular growing"], ingredients: [], image: "/images/products/2-tray-grow-rack.webp", gallery: [], price: 2499, pricePrefix: "From", size: "2-tray capacity", stock: "in-stock", featured: true, quantityAvailable: 5, tags: ["grow rack", "professional"], care: "Use indoors in a dry, stable area. Follow the supplied grow-light and assembly guidance once final specifications are confirmed.", benefitsCopy: "Controlled grow lighting, a compact footprint and an organised tray-and-light setup.",
    rackSpecifications: { trayCapacity: 2, growLight: "Professional grow light positioned above the single tray level.", whatsIncluded: ["Rack/frame", "Grow light support", "Space for 2 trays"], assembly: "Assembly details will be confirmed before dispatch.", delivery: "Delivery options and applicable charges will be confirmed." }
  },
  {
    id: "rack-3", slug: "3-tray-professional-grow-rack", name: "3-Tray Professional Grow Rack", actualProduct: "Wide Indoor Growing Station", category: "grow-rack",
    description: "A wider, single-level professional growing station designed to accommodate three microgreen trays beneath dedicated grow lighting.", shortDescription: "One single-level station for 3 grow trays.", flavour: [], usageIdeas: ["Restaurants", "Chefs", "Regular home growers", "Small-scale professional growers"], ingredients: [], image: "/images/products/3-tray-grow-rack.webp", gallery: [], price: 3199, pricePrefix: "From", size: "3-tray capacity", stock: "low-stock", featured: true, quantityAvailable: 3, tags: ["grow rack", "professional"], care: "Use indoors in a dry, stable area. Follow the supplied grow-light and assembly guidance once final specifications are confirmed.", benefitsCopy: "A wider controlled-light setup for regular growers who need three organised tray positions.",
    rackSpecifications: { trayCapacity: 3, growLight: "Professional grow light positioned above the single tray level.", whatsIncluded: ["Rack/frame", "Grow light support", "Space for 3 trays"], assembly: "Assembly details will be confirmed before dispatch.", delivery: "Delivery options and applicable charges will be confirmed." }
  }
];

// Product pages render this array automatically. Add another path to a product's
// `gallery` field whenever a new catalogue photograph is uploaded.
for (const product of products) {
  if (product.gallery.length === 0) product.gallery = [...catalogueGallery];
}

export const categoryLabels: Record<ProductCategory, string> = {
  fresh: "Fresh Microgreens",
  mix: "Mix Boxes",
  "grow-kit": "Grow Your Own",
  "grow-rack": "Grow Racks",
};

export function getProduct(slug: string) {
  return products.find((product) => product.slug === slug);
}

export function getProductsByCategory(category: ProductCategory) {
  return products.filter((product) => product.category === category);
}

export function productPath(product: Product) {
  if (product.category === "mix") return `/mixes/${product.slug}`;
  if (product.category === "grow-rack") return `/grow-racks/${product.rackSpecifications?.trayCapacity}-tray`;
  if (product.category === "grow-kit") return "/grow-at-home";
  return `/products/${product.slug}`;
}
