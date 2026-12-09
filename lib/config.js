// ============================================================
//  SITE SETTINGS: edit these values, then commit + push.
// ============================================================
// Change this text whenever you edit style.css or the js files, so visitors get the new version immediately.
export const ASSET_V = "20261208g";

export const SITE = {
  title: "Erasvg - Free SVG download & Free Tools Hub", // home page title (shown in Google and the browser tab)
  copyName: "Erasvg.com", // shown in the footer copyright line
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
export const toolHref = (t) => t.href || `/tools/${t.slug}`;
export const TOOL_GROUPS = ["SVG Tools", "Color Tools", "Image Tools", "CSS & Design Tools", "Generator Tools"];

export const TOOLS = [
  {
    slug: "svg-optimizer",
    name: "SVG Optimizer",
    group: "SVG Tools",
    short: "Shrink SVG files by removing junk code.",
    description:
      "Optimize and minify SVG files in your browser. Remove comments, metadata and editor data, round numbers and see how many bytes you save. Nothing is uploaded.",
    icon: `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h10l6 6v10H4z"/><path d="M14 4v6h6"/><path d="M8 15l3 3 5-6"/></svg>`,
  },
  {
    slug: "svg-to-png",
    name: "SVG to PNG Converter",
    group: "SVG Tools",
    short: "Turn any SVG into a PNG at the size you choose.",
    description:
      "Convert SVG files to high-resolution PNG images in your browser. Choose the size and a transparent or colored background. Nothing is uploaded.",
    icon: `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h10l6 6v10H4z"/><path d="M14 4v6h6"/><path d="M8 17l3-4 2 3 2-2 2 3"/></svg>`,
  },
  {
    slug: "mockup-generator",
    name: "Mockup Generator",
    group: "SVG Tools",
    short: "See your SVG on mugs, tote bags, shirts, frames and more.",
    description:
      "Upload an SVG and see it on 6 clean, minimal mockups chosen for your design category: mugs, tote bags, T-shirts, framed prints and more. Download any mockup as a PNG.",
    icon: `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10l3 4-3 2v10H7V10L4 8z"/><path d="M10 4q2 2.5 4 0"/></svg>`,
    extraScripts: ["/js/zip.js", "/js/mockups.js"],
  },
  {
    slug: "svg-color-editor",
    name: "SVG Color Editor",
    group: "SVG Tools",
    short: "Change the colors of your own SVG and export it.",
    description:
      "Upload or paste an SVG, change every color, try palettes and a background, then download it as SVG, PNG or JPG. Runs in your browser.",
    icon: `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 1.6-2.1-.4-1.1.2-2.4 1.6-2.4H17a4 4 0 0 0 4-4c0-5-4-9.5-9-9.5z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="7" r="1.2"/><circle cx="15" cy="8" r="1.2"/></svg>`,
    extraScripts: ["/js/svg-editor.js"],
  },
  {
    slug: "palette-generator",
    name: "Color Palette Generator",
    group: "Color Tools",
    short: "Generate palettes in one click, lock the colors you like.",
    description:
      "Generate beautiful color palettes with harmony modes. Lock colors, copy HEX codes and save your favorites.",
    icon: `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="4" height="12" rx="1.5"/><rect x="8" y="6" width="4" height="12" rx="1.5"/><rect x="13" y="6" width="4" height="12" rx="1.5"/><rect x="18" y="6" width="3" height="12" rx="1.5"/></svg>`,
    href: "/palette",
  },
  {
    slug: "image-color-picker",
    name: "Image Color Extractor",
    group: "Color Tools",
    short: "Pick exact colors from a photo and extract its palette.",
    description:
      "Upload an image, click to pick any color and copy its HEX, RGB or HSL value, or extract the main color palette automatically.",
    icon: `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/></svg>`,
  },
  {
    slug: "color-converter",
    name: "Color Converter",
    group: "Color Tools",
    short: "Convert between HEX, RGB, HSL, HSV and CMYK.",
    description:
      "Convert any color between HEX, RGB, HSL, HSV and CMYK instantly, with a color picker and one-click copy for every format.",
    icon: `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7h11l-3-3"/><path d="M17 17H6l3 3"/></svg>`,
  },
  {
    slug: "contrast-checker",
    name: "Color Contrast Checker",
    group: "Color Tools",
    short: "Check text and background contrast for WCAG.",
    description:
      "Check the contrast ratio of two colors and see if they pass WCAG AA and AAA for normal text, large text and interface elements.",
    icon: `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 3v18"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg>`,
  },
  {
    slug: "color-preview",
    name: "Color Live Preview",
    group: "Color Tools",
    short: "See your colors on a logo, web app, mobile app, branding kit and more.",
    description:
      "Preview any color palette live on a logo, web app, mobile app, branding kit, illustration and typography. Check contrast, shuffle color roles and copy the result.",
    icon: `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1.3"/><circle cx="12" cy="7.5" r="1.3"/><circle cx="15.5" cy="10" r="1.3"/><path d="M12 21c-1.5 0-2-1-1.5-2s.5-2-1-2.5"/></svg>`,
  },
  {
    slug: "gradient-generator",
    name: "Gradient Generator",
    group: "Color Tools",
    short: "Build linear, radial and conic gradients and copy the CSS.",
    description:
      "Design CSS gradients visually with unlimited color stops. Copy the CSS code or download the gradient as a PNG image.",
    icon: `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 12c4-4 6 4 10 0s6 2 8 0"/></svg>`,
  },
  {
    slug: "image-compressor",
    name: "Image Compressor",
    group: "Image Tools",
    short: "Make JPG, PNG and WebP files much smaller.",
    description:
      "Compress JPG, PNG and WebP images in your browser with an adjustable quality slider. See the savings and download single files or a ZIP.",
    icon: `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14l5-5 4 4 3-3 4 4"/><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 8v0"/></svg>`,
    extraScripts: ["/js/zip.js"],
  },
  {
    slug: "image-resizer",
    name: "Image Resizer",
    group: "Image Tools",
    short: "Resize photos to exact dimensions.",
    description:
      "Resize JPG, PNG and WebP images in your browser. Set exact dimensions and quality, see the size savings, and download.",
    icon: `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="13" height="13" rx="2"/><path d="M21 21l-6-6M21 21v-5M21 21h-5"/></svg>`,
  },
  {
    slug: "image-to-webp",
    name: "Image to WebP Converter",
    group: "Image Tools",
    short: "Convert JPG and PNG images to smaller WebP files.",
    description:
      "Convert JPG and PNG images to WebP in your browser with an adjustable quality setting. Batch convert several files at once.",
    icon: `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>`,
  },
  {
    slug: "favicon-generator",
    name: "Favicon Generator",
    group: "Image Tools",
    short: "Make favicon.ico and all icon sizes from one image.",
    description:
      "Create a favicon.ico, PNG icons and an Apple touch icon from any image. Download everything as a ZIP with the HTML code to paste.",
    icon: `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M12 8l1.3 2.7 3 .4-2.2 2.1.5 3-2.6-1.4-2.6 1.4.5-3L7.7 11l3-.4z"/></svg>`,
    extraScripts: ["/js/zip.js"],
  },
  {
    slug: "shadow-generator",
    name: "CSS Shadow Generator",
    group: "CSS & Design Tools",
    short: "Design box and text shadows and copy the CSS.",
    description:
      "Create smooth layered box-shadow and text-shadow effects visually. Adjust offset, blur, spread, color and opacity, then copy the CSS.",
    icon: `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="12" height="12" rx="3"/><path d="M8 20h12V8"/></svg>`,
  },
  {
    slug: "pattern-generator",
    name: "CSS Pattern Generator",
    group: "CSS & Design Tools",
    short: "Make seamless background patterns as CSS or SVG.",
    description:
      "Create seamless dots, grids, stripes, zigzags and more. Copy the CSS background, or download the pattern as an SVG or PNG.",
    icon: `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/></svg>`,
  },
  {
    slug: "font-pairing",
    name: "Font Pairing Generator",
    group: "CSS & Design Tools",
    short: "Find heading and body fonts that look great together.",
    description:
      "Browse hand-picked Google Fonts pairings by mood. Preview your own text, shuffle for ideas and copy the CSS.",
    icon: `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20L10 5l6 15"/><path d="M6.5 14h7"/><path d="M17 20v-8l3-1"/></svg>`,
  },
  {
    slug: "qr-code-generator",
    name: "QR Code Generator",
    group: "Generator Tools",
    short: "Make QR codes for links, text, Wi-Fi and email.",
    description:
      "Create QR codes for URLs, text, Wi-Fi and email in your browser. Choose colors and size, then download as PNG or SVG.",
    icon: `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3M21 14v3M14 21h3M21 21h0M17 17h4v4"/></svg>`,
    extraScripts: ["/js/qr-encoder.js"],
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
