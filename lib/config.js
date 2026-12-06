// ============================================================
//  SITE SETTINGS: edit these values, then commit + push.
// ============================================================
export const SITE = {
  name: "ERASVG",
  tagline: "Free SVG files and handy browser tools",
  // Your domain once you have one, e.g. "https://svghub.com" (no trailing slash).
  // Leave "" to use whatever domain the visitor is on.
  url: "https://erasvg.com",
  // Your Etsy shop link. While it still contains YOUR-SHOP, the Etsy buttons stay hidden.
  etsyUrl: "https://www.etsy.com/shop/YOUR-SHOP-NAME",
  contactEmail: "YOUR-EMAIL@example.com",
  // Shown on every design page and the About page. Change it to match your real terms.
  // Social media links shown in the footer. Replace with your real page addresses.
  social: {
    facebook: "https://www.facebook.com/",
    twitter: "https://x.com/",
    instagram: "https://www.instagram.com/",
  },
  // Short text next to your logo in the footer.
  blurb:
    "Free SVG files, color palettes and simple online tools for crafters, designers and small business owners.",
  // "Buy me a coffee" popup (shown now and then after downloads / color copies).
  // Put your own page here, e.g. "https://buymeacoffee.com/yourname". Set to "" to turn the popup off.
  coffeeUrl: "https://www.buymeacoffee.com/",
  license:
    "Free for personal and commercial projects (crafts, products you make, digital designs). Please do not resell, share or re-upload the SVG files themselves.",
};

export const etsyConfigured = () => !SITE.etsyUrl.includes("YOUR-SHOP");

// Browser tools. To add a tool: add a row here, create src/tools/<slug>.html
// and public/js/tools/<slug>.js, then run `node scripts/build-static.mjs`.
export const TOOLS = [
  {
    slug: "svg-to-png",
    name: "SVG to PNG Converter",
    short: "Turn any SVG into a PNG at the size you choose.",
    description:
      "Convert SVG files to high-resolution PNG images in your browser. Choose the size and a transparent or colored background. Nothing is uploaded.",
    icon: `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h10l6 6v10H4z"/><path d="M14 4v6h6"/><path d="M8 17l3-4 2 3 2-2 2 3"/></svg>`,
  },
  {
    slug: "color-preview",
    name: "Color Live Preview",
    short: "See your colors on a logo, web app, mobile app, branding kit and more.",
    description:
      "Preview any color palette live on a logo, web app, mobile app, branding kit, illustration and typography. Check contrast, shuffle color roles and copy the result.",
    icon: `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1.3"/><circle cx="12" cy="7.5" r="1.3"/><circle cx="15.5" cy="10" r="1.3"/><path d="M12 21c-1.5 0-2-1-1.5-2s.5-2-1-2.5"/></svg>`,
  },
  {
    slug: "image-resizer",
    name: "Image Resizer & Compressor",
    short: "Resize photos and shrink file size without leaving the page.",
    description:
      "Resize and compress JPG, PNG and WebP images in your browser. Set exact dimensions and quality, see the size savings, and download.",
    icon: `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="13" height="13" rx="2"/><path d="M21 21l-6-6M21 21v-5M21 21h-5"/></svg>`,
  },
  {
    slug: "image-to-webp",
    name: "Image to WebP Converter",
    short: "Convert JPG and PNG images to smaller WebP files.",
    description:
      "Convert JPG and PNG images to WebP in your browser with an adjustable quality setting. Batch convert several files at once.",
    icon: `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>`,
  },
  {
    slug: "image-color-picker",
    name: "Image Color Picker",
    short: "Pick exact colors from a photo and extract its palette.",
    description:
      "Upload an image, click to pick any color and copy its HEX, RGB or HSL value, or extract the main color palette automatically.",
    icon: `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/></svg>`,
  },
  {
    slug: "gradient-generator",
    name: "CSS Gradient Generator",
    short: "Build linear, radial and conic gradients and copy the CSS.",
    description:
      "Design CSS gradients visually with unlimited color stops. Copy the CSS code or download the gradient as a PNG image.",
    icon: `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 12c4-4 6 4 10 0s6 2 8 0"/></svg>`,
  },
];

// Blog articles live in src/blog/<slug>.html
export const ARTICLES = [
  {
    slug: "what-is-an-svg-file",
    title: "What Is an SVG File? A Beginner's Guide",
    description:
      "SVG files stay sharp at any size and are tiny to download. Learn what SVG is, how it differs from other formats, and where to use it.",
    date: "2026-12-05",
  },
  {
    slug: "svg-vs-png-vs-jpg",
    title: "SVG vs PNG vs JPG: Which Format Should You Use?",
    description:
      "A practical comparison of SVG, PNG and JPG: quality, file size, transparency and the best use for each format.",
    date: "2026-12-05",
  },
  {
    slug: "use-svg-files-with-cricut",
    title: "How to Use SVG Files with Cricut Design Space",
    description:
      "Step-by-step: upload an SVG to Cricut Design Space, resize it correctly, and get clean cuts every time.",
    date: "2026-12-05",
  },
  {
    slug: "use-svg-files-in-silhouette-studio",
    title: "How to Open and Use SVG Files in Silhouette Studio",
    description:
      "Learn which Silhouette Studio editions can import SVG files, how to open them, and what to do when a file looks wrong.",
    date: "2026-12-05",
  },
  {
    slug: "choose-a-color-palette",
    title: "How to Choose a Color Palette for Craft and Design Projects",
    description:
      "Simple color theory for non-designers: harmony types, the 60-30-10 rule, and how to build a palette that works.",
    date: "2026-12-05",
  },
];

// Categories shown in the SVG sidebar (in this order) and in the admin upload form.
export const SVG_CATEGORIES = [
  "Floral & Flowers",
  "Nature & Plants",
  "Animals & Pets",
  "Butterflies & Insects",
  "Christmas & Holidays",
  "Halloween",
  "Easter & Seasonal",
  "Love & Wedding",
  "Family & Mom Life",
  "Quotes & Typography",
  "Business & Profession",
  "Education & Teachers",
  "Sports & Fitness",
  "Food & Drinks",
  "Travel & Adventure",
  "Retro & Vintage",
  "Boho & Cottagecore",
  "Western & Cowboy",
  "Faith & Religious",
  "Hobbies & Lifestyle",
];
