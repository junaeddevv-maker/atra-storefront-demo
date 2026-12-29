/**
 * ATRA Storefront Configuration
 * -----------------------------------------------------------
 * Edit ONLY this file to customize the demo for a real client.
 * Replace `whatsappNumber` with the client's BD number (with 880 prefix, no + or spaces).
 */
window.STORE_CONFIG = {
  brand: {
    name: "ATRA",
    tagline: "Quiet Luxury Fragrances · Bangladesh",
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
      shortLine: "Smoked cedar, warm amber & dry oud.",
      concentration: "28% Extrait",
      longevity: "9–11 hrs",
      bestFor: "Evenings & Winters",
      image: "assets/oud-nocturne.jpg",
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
      shortLine: "Crisp green tea, citrus zest & wet earth.",
      concentration: "24% Eau de Parfum",
      longevity: "7–9 hrs",
      bestFor: "Daily & Office Wear",
      image: "assets/rain-vetiver.jpg",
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
        "Fresh enough for midday Dhaka heat without fading before sunset. Clean, grounded, and unmistakably understated.",
    },
    {
      id: "saffron-attar",
      name: "Kesar Amber",
      code: "OIL 03",
      category: "Attar Oil",
      shortLine: "Alcohol-free saffron, honeyed resin & sandalwood.",
      concentration: "100% Pure Oil",
      longevity: "12+ hrs",
      bestFor: "Jumma, Gifting & Layering",
      image: "assets/saffron-attar.jpg",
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
        "Zero alcohol, maximum depth. A single swipe behind the wrist stays warm and radiant from morning through midnight.",
    },
    {
      id: "discovery-set",
      name: "The Discovery Coffret",
      code: "SET 04",
      category: "Discovery",
      shortLine: "Try all signature scents before committing to 50 ml.",
      concentration: "4 × 5 ml Sprays",
      longevity: "Full Wear Tests",
      bestFor: "First-Time Buyers & Gifts",
      image: "assets/discovery-set.jpg",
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
        "Never blind-buy a full bottle again. Test each composition across real days in Bangladesh weather, then redeem ৳300 off your favorite full-size bottle.",
    },
  ],
  faqs: [
    {
      q: "How do I pay? Is Cash on Delivery available?",
      a: "Yes — Cash on Delivery is available in all 64 districts across Bangladesh. Simply tap Order via WhatsApp with your name, phone number, and address; our team confirms before dispatch.",
    },
    {
      q: "How long does delivery take?",
      a: "Inside Dhaka orders arrive within 24–48 hours (৳70 delivery). Outside Dhaka orders arrive within 2–4 working days via trusted courier (৳120 delivery). Orders of ৳3,500 or more ship free.",
    },
    {
      q: "How long do the scents last in Bangladesh humidity?",
      a: "Our Eau de Parfum and Extrait formulas are blended at 24%–28% oil concentration specifically for warm, humid weather—typically lasting 7–11 hours on skin and longer on cotton clothing. Our pure attar oil lasts 12+ hours.",
    },
    {
      q: "What if I want to exchange or try before committing?",
      a: "Start with The Discovery Coffret (৳950) to test four vials at home—it includes a ৳300 voucher for any 50 ml bottle. Unopened sealed bottles can be exchanged within 7 days of delivery.",
    },
  ],
};
