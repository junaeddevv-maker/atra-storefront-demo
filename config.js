/**
 * ATRA Storefront Configuration
 * -----------------------------------------------------------
 * Edit ONLY this file to customize the demo for a real client.
 * Replace `whatsappNumber` with the client's BD number (with 880 prefix, no + or spaces).
 */
window.STORE_CONFIG = {
  brand: {
    name: "ATRA",
    tagline: "Small-Batch Fragrances · Dhaka, Bangladesh",
    whatsappNumber: "8801700000000", // Replace with real client WhatsApp number
    instagramHandle: "@atra.scents",
    city: "Dhaka, Bangladesh",
  },
  currency: "৳",
  deliveryFees: {
    dhaka: { label: "Inside Dhaka (24–48h)", fee: 70 },
    outside: { label: "Outside Dhaka (2–4 days)", fee: 120 },
  },
  freeDeliveryThreshold: 3500,
  products: [
    {
      id: "oud-nocturne",
      name: "Oud Nocturne",
      code: "NO. 01",
      category: "Eau de Parfum",
      mood: "Evening & Winter",
      accent: "brass",
      shortLine: "Smoked cedar, dry incense, dark oud.",
      concentration: "28% Extrait",
      longevity: "9–11 hrs",
      bestFor: "Evenings & Winters",
      image: "assets/oud-nocturne.jpg",
      imageWebp: "assets/oud-nocturne.webp",
      imageAlt: "Oud Nocturne deep amber glass perfume bottle on a travertine stone riser",
      sizes: [
        { label: "30 ml", price: 1450 },
        { label: "50 ml", price: 2250 },
      ],
      notes: {
        top: "Cardamom, Bergamot Peel",
        heart: "Smoked Cedar, Dry Incense",
        base: "Dark Oud, Labdanum, Warm Amber",
      },
      description:
        "Composed for humid nights and quiet rooms. Opens brisk with crushed cardamom before settling into a smooth, skin-close veil of aged cedar and resinous amber.",
    },
    {
      id: "rain-vetiver",
      name: "Monsoon Vetiver",
      code: "NO. 02",
      category: "Eau de Parfum",
      mood: "Office & Heat",
      accent: "olive",
      shortLine: "Green mandarin, white tea, wet earth.",
      concentration: "24% Eau de Parfum",
      longevity: "7–9 hrs",
      bestFor: "Daily & Office Wear",
      image: "assets/rain-vetiver.jpg",
      imageWebp: "assets/rain-vetiver.webp",
      imageAlt: "Monsoon Vetiver clear glass perfume bottle with brass cap in morning sunlight",
      sizes: [
        { label: "30 ml", price: 1290 },
        { label: "50 ml", price: 1950 },
      ],
      notes: {
        top: "Green Mandarin, Neroli, Rain Accord",
        heart: "White Tea, Crushed Cypress",
        base: "Haitian Vetiver, Clean Musk",
      },
      description:
        "Fresh enough for midday Dhaka heat without fading before sunset. Clean, grounded, and calm from office AC straight into evening traffic.",
    },
    {
      id: "saffron-attar",
      name: "Kesar Amber",
      code: "OIL 03",
      category: "Attar Oil",
      mood: "Jumma & Layer",
      accent: "brass",
      shortLine: "Alcohol-free saffron, honeyed resin, sandalwood.",
      concentration: "100% Pure Oil",
      longevity: "12+ hrs",
      bestFor: "Jumma, Gifting & Layering",
      image: "assets/saffron-attar.jpg",
      imageWebp: "assets/saffron-attar.webp",
      imageAlt: "Kesar Amber faceted amber glass attar oil bottle with solid brass cap on walnut coaster",
      sizes: [
        { label: "6 ml", price: 890 },
        { label: "12 ml", price: 1590 },
      ],
      notes: {
        top: "Kashmiri Saffron, Nutmeg",
        heart: "Golden Amber, Warm Honey",
        base: "Mysore Sandalwood, Soft Musk",
      },
      description:
        "Zero alcohol, deep projection. A single swipe on the inner wrist stays warm and radiant from morning through midnight.",
    },
    {
      id: "discovery-set",
      name: "The Discovery Coffret",
      code: "SET 04",
      category: "Discovery",
      mood: "Test First",
      accent: "brass",
      shortLine: "Four 5 ml sprays with ৳300 credit toward any 50 ml.",
      concentration: "4 × 5 ml Sprays",
      longevity: "Full Wear Tests",
      bestFor: "First-Time Buyers & Gifts",
      image: "assets/discovery-set.jpg",
      imageWebp: "assets/discovery-set.webp",
      imageAlt: "Minimalist fragrance discovery set with four slender glass vials on raw cream linen",
      sizes: [
        { label: "4 × 5 ml Box", price: 950 },
      ],
      notes: {
        top: "Includes Oud Nocturne & Monsoon Vetiver",
        heart: "Plus Two Seasonal Atelier Releases",
        base: "Includes ৳300 credit toward a 50 ml bottle",
      },
      description:
        "Wear all four compositions through real Dhaka days before buying a full bottle. Redeem ৳300 toward any 50 ml release when you pick your signature.",
    },
  ],
  layeringRituals: [
    {
      id: "daytime-monsoon",
      label: "Daytime Monsoon",
      weather: "Warm commute · Office AC",
      steps: "One swipe of Kesar Amber oil on inner wrists, followed by two sprays of Monsoon Vetiver on the collar.",
      longevity: "10–12 hrs on skin & cotton",
      items: [
        { productId: "saffron-attar", sizeIndex: 0 },
        { productId: "rain-vetiver", sizeIndex: 0 },
      ],
    },
    {
      id: "after-dusk",
      label: "After Dusk",
      weather: "Humid nights · Dinner & winter",
      steps: "Layer Kesar Amber along the pulse points first, then mist Oud Nocturne across shoulders for a smoked cedar trail.",
      longevity: "12–14 hrs into the night",
      items: [
        { productId: "saffron-attar", sizeIndex: 0 },
        { productId: "oud-nocturne", sizeIndex: 0 },
      ],
    },
  ],
  faqs: [
    {
      q: "How do I pay? Is Cash on Delivery available?",
      a: "Cash on Delivery is available across all 64 districts in Bangladesh. Enter your name, mobile number, and address in the bag, then confirm on WhatsApp—nothing is charged online.",
    },
    {
      q: "How fast is delivery inside and outside Dhaka?",
      a: "Inside Dhaka orders arrive in 24–48 hours (৳70 delivery; orders before 4 PM dispatch same/next morning). Outside Dhaka orders take 2–4 working days via courier (৳120). Orders of ৳3,500 or more ship free.",
    },
    {
      q: "Do the scents hold up in Dhaka heat and humidity?",
      a: "Yes. Every spray is bottled at 24%–28% oil concentration specifically for warm, humid weather—lasting 7–11 hours on skin and longer on cotton. Kesar Amber pure oil lasts 12+ hours.",
    },
    {
      q: "Can I test before buying a full 50 ml bottle?",
      a: "Start with The Discovery Coffret (৳950). It includes four 5 ml glass atomizers plus a ৳300 credit toward any 50 ml bottle. Unopened sealed bottles may also be exchanged within 7 days.",
    },
  ],
};
