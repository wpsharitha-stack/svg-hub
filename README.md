# SVG Hub: update 3 (මාර්ගෝපදේශය)

## මේ update එකේ අලුත් දේවල්

1. **Color Palettes පුස්තකාලය** (`/palettes`): palettes **1250+** (අතින් තෝරපු 74 + algorithm එකෙන් හදපු 1178). Search, trending chips, categories 19ක් (`/palettes/category/pastel`), හැම palette එකකටම වෙනම පිටුව (`/palettes/sunset-lagoon`).
2. හැම palette එකකම **download බොත්තම** (පොඩි ↓ icon එක): **PNG, CSS, TXT**.
3. **Download බොත්තම minimal** කළා (දැන් orange නෑ, පොඩි border එකක් විතරයි).
4. **Mobile එකේ SVG grid තීරු 2ක්** (palettes වලත් 2ක්).
5. **Social media icons** (Facebook, X/Twitter, Instagram) footer එකේ.
6. **Admin එකේ Blog**: post එකතු කරන්න, edit කරන්න, delete කරන්න (`/admin`).
7. **Favicon** (`favicon.svg`, `favicon.ico`, `apple-touch-icon.png`).
8. **ඔබේ logo**: `public/logo.png` ගොනුවක් තිබුණොත් header එකේ ඒක පෙනෙනවා. නැත්නම් text logo එක පෙනෙනවා.
9. Palette එක උඩින් mouse ගෙනියද්දි **motion** (card එක උස්වෙලා, color එක ලොකු වෙනවා) සහ **එක් එක් color code එක copy කරන්න** (color එක click කරන්න).
10. **QR generator අයින් කළා**. ඒ වෙනුවට **Color Live Preview** (`/tools/color-preview`): LOGO, WEB APP, MOBILE APP, BRANDING KIT, ILLUSTRATION, TEXTS.

හැම palette පිටුවකම "Preview in design" (preview tool එකට) සහ "Edit in generator" බොත්තම් තියෙනවා. Favourites පිටුවේ saved palettes පෙනෙනවා.

## පියවර 1: ඔබේ project එකට දාන හැටි

1. zip එක unzip කරන්න. ඇතුලේ තියෙන ගොනු/ෆෝල්ඩර ඔබේ `svg-hub` project folder එකට copy කරලා **replace** කරන්න.
   - zip එකේ `wrangler.toml` සහ `schema.sql` නැහැ. ඔබේ ඒවා එහෙමම තියෙනවා.
2. **පරණ ගොනු 5ක් මකන්න** (VS Code terminal, PowerShell):
```powershell
Remove-Item public\blog\index.html, public\tools\qr-code-generator.html, public\js\tools\qr-code-generator.js, public\js\qr-encoder.js, src\tools\qr-code-generator.html -ErrorAction SilentlyContinue
```
3. ඔබේ logo එක `public` ෆෝල්ඩරයට **`logo.png`** නමින් දාන්න (පහළ බලන්න).
4. Push කරන්න (එකින් එක run කරන්න):
```powershell
git add .
git commit -m "update 3: palettes, color preview, blog admin, social, favicon"
git push
```
විනාඩි 1-2කින් Cloudflare Pages deploy කරනවා. **අලුත් D1 command එකක් ඕන නෑ**: blog table එක admin එක පළමු වරට පාවිච්චි කරද්දි ස්වයංක්‍රීයව හැදෙනවා.

## ඔබේ logo (`logo.png`)

- මම ඔබේ logo.png එක දැක්කේ නෑ (එවපු ගොනු අතර එය නෑ). ඒ නිසා zip එකේ logo එකක් නෑ.
- `public\logo.png` විදිහට දාන්න. උස ~36px වගේ පෙනෙනවා, ඒ නිසා **පළල වැඩි, පසුබිම පාරදෘශ්‍ය (transparent) PNG එකක්** වඩාත් හොඳයි (නමත් එහි ඇතුලත් logo එකක් නම් better, text logo එක ස්වයංක්‍රීයව සඟවනවා).
- logo.png නැති වෙලාවට පරණ "SVGHub" text logo එක පෙනෙනවා.
- Favicon එක දැනට මම හදපු සරල icon එකක්. ඔබේ logo එකෙන් favicon එක හදාගන්න: realfavicongenerator.net වගේ තැනකට logo එක දීලා ලැබෙන `favicon.ico`, `favicon.svg` (හෝ png) ගොනු `public` එකට දමන්න.

## Social media links

`lib/config.js` හි `social` කොටසේ ඔබේ ඇත්ත page ලිපිනයන් දාන්න (දැන් තියෙන්නේ facebook.com / x.com / instagram.com මුල් පිටු):
```js
social: {
  facebook: "https://www.facebook.com/ඔබේ-පිටුව",
  twitter: "https://x.com/ඔබේ-නම",
  instagram: "https://www.instagram.com/ඔබේ-නම",
},
```
එකක් ඕන නැත්නම් `""` (හිස්) කරන්න, එවිට icon එක පෙනෙන්නේ නෑ. ඉන්පසු `node scripts/build-static.mjs`, `git add .`, `git commit`, `git push`.

## Blog admin පාවිච්චි කරන හැටි

1. `/admin` → password එකෙන් log වෙන්න. පහළට ගියාම **Write a blog post**.
2. Title, (අවශ්‍ය නම්) address, short summary, post text ලියන්න. Formatting: `# Heading`, `**bold**`, `- list`, `[link](https://...)`, `![පින්තූරය](https://...)`.
3. **Publish post**. ඒ ගමන්ම `/blog/ඔබේ-address` එකේ පෙනෙනවා, blog list එකේ, home page එකේ, sitemap එකේත්.
4. **Your blog posts** වගුවෙන් **Edit** හෝ **Delete**.
- මුල් guide ලිපි 5 project එකේ ගොනු නිසා admin එකේ delete කරන්න බෑ. (ඕන නම් මට කියන්න.)

## Palettes ගැන

- Palette දත්ත ගොනු: `lib/palette-curated.js` (අතින් තෝරපු, ඔබටත් පේළියක් එකතු කරන්න පුළුවන්) සහ `lib/palette-generated.js` (algorithm එකෙන් හදපු, අතින් වෙනස් කරන්න එපා).
- Generated ඒවා අලුතින් හදන්න: `node scripts/generate-palettes.mjs`.
- Download එක (PNG, CSS, TXT) ඔබේ browser එකේම හැදෙනවා.
- Palette ගණන ඉහළ නිසා `/sitemap.xml` එකේ palette පිටු 1250ක් ඇතුළත් වෙනවා. Google ට එය යවන්න.

## පරණ උපදෙස් (සාරාංශය)

- **Admin password:** Cloudflare → Pages project → Settings → Variables and Secrets → `ADMIN_PASSWORD` (Secret) → Retry deployment.
- **ඔබේ තොරතුරු:** `lib/config.js` (`etsyUrl`, `contactEmail`, `url`, `license`, `social`), ඉන්පසු `node scripts/build-static.mjs` + push.
- **Domain ගත්තම:** Pages → Custom domains, `config.js` හි `url`, Search Console එකට `sitemap.xml`.
- **AdSense:** `<div class="ad-slot">` තියෙන තැන්වල code එක දාන්න.

## ගැටලු සහ විසඳුම්

| ගැටලුව | හේතුව | විසඳුම |
|---|---|---|
| `/admin` එකේ "ADMIN_PASSWORD is not set" | secret එක නෑ | Settings → Secret එක + Retry deployment |
| Blog post save කරද්දි "Database error" | `DB` binding නෑ | Settings → Bindings → `DB` |
| Logo පෙනෙන්නේ නෑ | `public/logo.png` නෑ / push කරලා නෑ | ගොනුව දාලා push කරන්න |
| Social icon වැරදි තැනකට යනවා | `config.js` හි ලිපිනය වෙනස් කරලා නෑ | ඉහත "Social media links" |
| පරණ QR page එක තාම පෙනෙනවා | පරණ ගොනු මකලා නෑ | පියවර 1 හි Remove-Item command එක |
| අලුත් tool/පිටු නෑ | build command run කරලා නෑ | `node scripts/build-static.mjs` |
