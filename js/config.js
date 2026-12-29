/**
 * Editable clinic & content configuration.
 * Replace the bracketed placeholder values with your real clinic details.
 * Leave `price`, `doctor.photo`, `reviews`, and `beforeAfter` as null/empty
 * until you have real, consented details to display.
 */
window.CLINIC_CONFIG = {
  clinicName: "[CLINIC NAME]",
  tagline: "Calm, precision-guided dental care",
  city: "[CITY]",
  address: "[ADDRESS]",
  phoneDisplay: "[PHONE]",
  phoneHref: "tel:+0000000000",
  whatsappNumber: "", // digits with country code only, e.g. "919876543210"
  whatsappDisplay: "[WHATSAPP]",
  hours: "[HOURS]",
  mapEmbedUrl: null, // paste Google Maps embed URL later if desired

  doctor: {
    name: "[DOCTOR NAME]",
    degree: "[DEGREE]",
    experience: "[EXPERIENCE]",
    bio: "Replace this line with a short, factual introduction once clinic details are ready.",
    photo: null, // e.g. "assets/images/doctor-portrait.jpg"
  },

  // Set true only after providing real consented items
  showReviews: false,
  reviews: [],
  showBeforeAfter: false,
  beforeAfter: [],

  // Optional scroll-scrubbing WebP frame sequence exported from Step 2 video:
  // ffmpeg -i hero.mp4 -vf "fps=20,scale=1600:-2" -c:v libwebp -quality 75 assets/frames/hero_%04d.webp
  // ffmpeg -i hero.mp4 -vf "fps=10,scale=800:-2" -c:v libwebp -quality 70 assets/frames-mobile/hero_%04d.webp
  heroSequence: {
    enabled: false, // flip to true after exporting hero_0001.webp ... frames
    desktopDir: "assets/frames",
    mobileDir: "assets/frames-mobile",
    prefix: "hero_",
    ext: ".webp",
    pad: 4,
    desktopCount: 120,
    mobileCount: 60,
  },

  // Six hero-quality treatment objects in the 3D arc carousel
  // Note: `price` intentionally omitted (null) per setup choice.
  treatments: [
    {
      id: "whitening",
      name: "Whitening",
      displayWord: "WHITENING",
      index: "01",
      shortBenefit: "Gentle shade refinement designed for natural enamel glow.",
      detail: "A sensitivity-aware brightening session tailored around your baseline tooth tone and comfort.",
      image: "assets/images/cutouts/treatment-whitening.webp",
      fallbackImage: "assets/images/treatment-whitening.jpg",
      alt: "Glossy whitened porcelain molar surrounded by mint and coral 3D sparkle accents",
      bg: "#06343D",
      bgAccent: "#0C4E59",
      fg: "#F7F5F0",
      fgMuted: "rgba(247, 245, 240, 0.72)",
      wordColor: "rgba(127, 224, 201, 0.16)",
      wordStroke: "rgba(127, 224, 201, 0.30)",
      pillBg: "#7FE0C9",
      pillFg: "#06343D",
      price: null,
    },
    {
      id: "implants",
      name: "Implants",
      displayWord: "IMPLANTS",
      index: "02",
      shortBenefit: "Biocompatible titanium foundation topped with lifelike ceramic.",
      detail: "Digital planning guides exact implant alignment so replacement teeth feel balanced and secure.",
      image: "assets/images/cutouts/treatment-implant.webp",
      fallbackImage: "assets/images/treatment-implant.jpg",
      alt: "Machined titanium dental implant screw with glossy ceramic crown hovering above the abutment",
      bg: "#7FE0C9",
      bgAccent: "#9BEAD7",
      fg: "#06343D",
      fgMuted: "rgba(6, 52, 61, 0.72)",
      wordColor: "rgba(6, 52, 61, 0.12)",
      wordStroke: "rgba(6, 52, 61, 0.24)",
      pillBg: "#06343D",
      pillFg: "#F7F5F0",
      price: null,
    },
    {
      id: "aligners",
      name: "Aligners",
      displayWord: "ALIGNERS",
      index: "03",
      shortBenefit: "Removable crystal-clear trays mapped to subtle staged movement.",
      detail: "Custom translucent shells fit seamlessly into daily routines with predictable digital check-ins.",
      image: "assets/images/cutouts/treatment-aligner.webp",
      fallbackImage: "assets/images/treatment-aligner.jpg",
      alt: "Crystal-clear glossy orthodontic aligner tray floating at a three-quarter angle",
      bg: "#F7F5F0",
      bgAccent: "#ECE8DF",
      fg: "#06343D",
      fgMuted: "rgba(6, 52, 61, 0.68)",
      wordColor: "rgba(6, 52, 61, 0.08)",
      wordStroke: "rgba(255, 122, 89, 0.34)",
      pillBg: "#FF7A59",
      pillFg: "#06343D",
      price: null,
    },
    {
      id: "root-canal",
      name: "Root Canal",
      displayWord: "ROOT CANAL",
      index: "04",
      shortBenefit: "Calm, magnified endodontic care focused on saving natural teeth.",
      detail: "Modern numbing protocols and precision shaping clear discomfort while preserving the tooth structure.",
      image: "assets/images/cutouts/treatment-root-canal.webp",
      fallbackImage: "assets/images/treatment-root-canal.jpg",
      alt: "Clean stylized molar cutaway showing enamel, pale mint dentin, and warm coral root canal core",
      bg: "#FF7A59",
      bgAccent: "#FF9276",
      fg: "#06343D",
      fgMuted: "rgba(6, 52, 61, 0.78)",
      wordColor: "rgba(247, 245, 240, 0.28)",
      wordStroke: "rgba(6, 52, 61, 0.18)",
      pillBg: "#06343D",
      pillFg: "#F7F5F0",
      price: null,
    },
    {
      id: "braces",
      name: "Braces",
      displayWord: "BRACES",
      index: "05",
      shortBenefit: "Low-profile brackets engineered for steady, controlled alignment.",
      detail: "Classic precision orthodontics suited for teens and adults who need fine rotational control.",
      image: "assets/images/cutouts/treatment-braces.webp",
      fallbackImage: "assets/images/treatment-braces.jpg",
      alt: "Glossy pearl-white dental arch model with metallic orthodontic braces and mint and coral ties",
      bg: "#0D4F59",
      bgAccent: "#146874",
      fg: "#F7F5F0",
      fgMuted: "rgba(247, 245, 240, 0.74)",
      wordColor: "rgba(247, 245, 240, 0.12)",
      wordStroke: "rgba(127, 224, 201, 0.30)",
      pillBg: "#FF7A59",
      pillFg: "#06343D",
      price: null,
    },
    {
      id: "kids",
      name: "Kids Care",
      displayWord: "KIDS CARE",
      index: "06",
      shortBenefit: "Friendly first visits built around patience, prevention, and play.",
      detail: "Unhurried check-ups and gentle habit coaching that help young patients feel completely at ease.",
      image: "assets/images/cutouts/treatment-kids.webp",
      fallbackImage: "assets/images/treatment-kids.jpg",
      alt: "Friendly glossy 3D cartoon tooth character holding a mint and coral kids toothbrush",
      bg: "#FCEAE2",
      bgAccent: "#F7DDD1",
      fg: "#06343D",
      fgMuted: "rgba(6, 52, 61, 0.70)",
      wordColor: "rgba(255, 122, 89, 0.16)",
      wordStroke: "rgba(6, 52, 61, 0.18)",
      pillBg: "#06343D",
      pillFg: "#F7F5F0",
      price: null,
    },
  ],

  // Section 04: Your Visit in 4 Steps
  visitSteps: [
    {
      num: "01",
      title: "Consultation",
      summary: "An unhurried conversation about comfort, questions, and goals before any examination begins.",
      accent: "#7FE0C9",
    },
    {
      num: "02",
      title: "Digital Scan",
      summary: "Low-discomfort optical imaging maps every tooth clearly without messy putty impressions.",
      accent: "#F7F5F0",
    },
    {
      num: "03",
      title: "Treatment",
      summary: "Gentle, precision-guided care paced around your comfort with clear updates at every stage.",
      accent: "#FF7A59",
    },
    {
      num: "04",
      title: "Aftercare",
      summary: "Simple written home-care guidance and follow-up check-ins to support long-term oral health.",
      accent: "#7FE0C9",
    },
  ],

  // Section 07: 3D Clinic Tour Gallery Corridor
  // Drop optional images at the placeholder paths to swap them in automatically.
  clinicTour: [
    {
      index: "01",
      name: "Reception Lounge",
      caption: "Curved pearl walls, quiet seating, and natural daylight from the moment you arrive.",
      image: "assets/images/clinic-reception.jpg",
      placeholderFile: null,
      alt: "Modern dental clinic reception with curved pearl-white walls, mint fluted desk, indoor plants, and warm coral chair",
    },
    {
      index: "02",
      name: "Treatment Suite",
      caption: "Spotless, softly lit care rooms designed to feel calm rather than clinical.",
      image: "assets/images/treatment-room.jpg",
      placeholderFile: null,
      alt: "Modern bright white dental treatment suite with mint-teal dental chair and frosted windows",
    },
    {
      index: "03",
      name: "Digital Scan Room",
      caption: "Dedicated optical imaging space for clear previews and treatment planning.",
      image: null,
      placeholderFile: "assets/images/clinic-scan-room.jpg",
      alt: "Placeholder frame for clinic digital scan room",
    },
    {
      index: "04",
      name: "Calm Recovery Lounge",
      caption: "A quiet corner for post-visit rest, water, and unhurried aftercare notes.",
      image: null,
      placeholderFile: "assets/images/clinic-lounge.jpg",
      alt: "Placeholder frame for clinic recovery lounge",
    },
  ],

  // Section 10: Neutral, helpful FAQ accordion items (no invented pricing or medical claims)
  faqs: [
    {
      q: "How does booking a care plan work?",
      a: "Select up to 3 treatments you want to ask about, enter your name, phone number, and preferred date in the drawer, and send the summary via WhatsApp. Your dentist confirms the final plan after an in-person examination.",
    },
    {
      q: "Are treatment prices listed on this page?",
      a: "Pricing is intentionally omitted until confirmed with the clinic. Every case is assessed individually during your consultation before any fee estimate is shared.",
    },
    {
      q: "What should I expect during my first visit?",
      a: "We start with a conversation about your goals and comfort, perform a careful examination (and digital scan when helpful), and walk through options clearly with no rush to decide.",
    },
    {
      q: "How do I replace the clinic placeholders with real details?",
      a: "Open js/config.js and edit clinicName, city, address, phoneDisplay, whatsappNumber, hours, doctor details, optional prices, and mapEmbedUrl. Everything across the page updates automatically.",
    },
    {
      q: "Can I add real patient reviews and before/after photos later?",
      a: "Yes. Keep showReviews and showBeforeAfter set to false until you have real, patient-consented reviews or photos. Add them in js/config.js and flip the flags to true.",
    },
  ],
};
