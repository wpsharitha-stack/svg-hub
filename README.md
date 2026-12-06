# ERASVG: update 4b (small changes)

- Site name **ERASVG**, url **https://erasvg.com** (`lib/config.js`). Canonical, sitemap, robots දැන් erasvg.com පාවිච්චි කරනවා.
- Sidebar categories වල ඉලක්කම් අයින් කරලා icons (එකිනෙකට වෙනස්) දැම්මා.
- සියලු animations (hover, popup, sidebar, menu, page load, dark mode switch) මීට වඩා සුමටව. `prefers-reduced-motion` ඇති අයට animation නෑ.
- Push කරන්න: `git add .`, `git commit -m "erasvg name, icons, smooth motion"`, `git push`. Domain එක Cloudflare Pages → Custom domains වලට සම්බන්ධ කරලා නැත්නම් ඒකත් කරන්න.

---

# update 4 (කලින් මාර්ගෝපදේශය)

## මේ update එකේ අලුත් දේවල්

1. **Orange අයින් කළා**, ඔබේ main color **#5BA084** දැන් සියලු තැන්වල (බොත්තම්, links, favicon). අකුරු කියවීමට පහසු වෙන්න බොත්තම් වල අකුරු තද කොළ පාටින්.
2. **Palette → Live preview:** palette card එකේ **ඇහැ (👁) icon** එක, palette පිටුවේ "Preview in design" බොත්තම, සහ preview tool එකේ **"Choose from palette library"** (search කරලා palette එකක් select කරන්න). Palette එකේ colors කෙලින්ම preview එකට යනවා.
3. **SVG පිටු වලට sidebar:** All, Popular, Trending, Favourites + categories 20 (01. Floral & Flowers ... 20. Hobbies & Lifestyle). Header එකෙන් Popular tab එක අයින් කළා. අලුත් පිටුව `/trending`.
4. **Palette පිටු වලට sidebar:** New, Popular, Random, Favourites + color dot සහිත categories 30 (Neon ... Christmas). Header එකෙන් favourites icon එක අයින් කළා (sidebar එකේ සහ footer එකේ තියෙනවා). Palettes දැන් **1370+**.
5. **Buy me a coffee popup** (skip කරන්න පුළුවන්): SVG download **1, 3, 8, 13, 18...** වෙනි වාරවල, සහ palette color copy / download **1, 3, 8, 13, 18...** වෙනි වාරවල.
6. **Footer එකේ logo කොටස:** logo, කෙටි විස්තරය, social links.
7. Admin එකේ SVG category එක දැන් **dropdown** එකක් (categories 20).

## පියවර 1: project එකට දාන හැටි

1. zip එක unzip කරලා ඇතුලේ ගොනු ඔබේ `svg-hub` folder එකට copy කරලා **replace** කරන්න (`wrangler.toml`, `schema.sql`, `logo.png` zip එකේ නෑ, ඔබේ ඒවා එහෙමම තියෙනවා).
2. මකන්න ඕන ගොනු නෑ.
3. Push කරන්න (එකින් එක):
```powershell
git add .
git commit -m "update 4: new color, sidebars, coffee popup, footer"
git push
```
අලුත් D1 command එකක් ඕන නෑ (popular palettes table එක ස්වයංක්‍රීයව හැදෙනවා).

## ඔබ වෙනස් කළ යුතු දේවල් (`lib/config.js`)

- **`coffeeUrl`:** දැන් `https://www.buymeacoffee.com/` (මුල් පිටුව). ඔබේ ඇත්ත page එක දාන්න, උදා `https://buymeacoffee.com/ඔබේ-නම`. popup එක අවශ්‍ය නැත්නම් `""` කරන්න.
- **`social`:** Facebook, X, Instagram ලිපිනයන්.
- **`blurb`:** footer එකේ logo යට පෙනෙන කෙටි විස්තරය.
- **`SVG_CATEGORIES`:** sidebar එකේ categories 20 (නම් වෙනස් කරන්න පුළුවන්).
ඉන්පසු `node scripts/build-static.mjs`, `git add .`, `git commit -m "settings"`, `git push`.

## Popup එකේ රටාව වෙනස් කරන්න

`public/js/coffee.js` හි `due(n)` function එක (දැන්: 1, 3, ඊට පස්සේ සෑම 5කට වරක්: 8, 13, 18...). උදා සෑම 5 වෙනි එකටම (5, 10, 15) ඕන නම්:
```js
return n === 1 || n === 3 || (n > 3 && n % 5 === 0);
```

## පරණ SVG වල category

ඔබ කලින් දාපු SVG වල category (Shapes, Nature, Flowers...) sidebar එකේ **"Other"** යටතේ පෙනෙනවා. ඒවා `/admin` → Manage designs එකේ අලුත් categories 20න් එකකට මාරු කරන්න.

## Popular / Trending කියන්නේ

- **Popular (SVG):** වැඩිම download.
- **Trending (SVG):** අලුත් designs වලට වැඩි බරක් දෙන download ගණන (දිනයකට download).
- **Popular (palettes):** වැඩියෙන්ම copy / download / save කරපු ඒවා. මුලදී කිසිවෙකු ඒවා පාවිච්චි කරලා නැති නිසා සාමාන්‍ය පිළිවෙලින් පෙනෙනවා, පාවිච්චි වෙද්දී වෙනස් වෙනවා.

## පරණ උපදෙස් (සාරාංශය)

- **Admin password:** Cloudflare → Pages → Settings → Variables and Secrets → `ADMIN_PASSWORD` + Retry deployment.
- **Logo:** `public/logo.png` ගොනුවක් දැම්මම header එකේ සහ footer එකේ පෙනෙනවා.
- **Domain ගත්තම:** Pages → Custom domains, `config.js` හි `url`, Search Console එකට `sitemap.xml`.
- **AdSense:** `<div class="ad-slot">` තියෙන තැන්වලට code එක.
- **Blog admin:** `/admin` පහළ කොටස. **Palettes:** `lib/palette-curated.js`, `node scripts/generate-palettes.mjs`.

## ගැටලු සහ විසඳුම්

| ගැටලුව | හේතුව | විසඳුම |
|---|---|---|
| Coffee popup එකේ link එක මුල් පිටුවට යනවා | `coffeeUrl` වෙනස් කරලා නෑ | `lib/config.js` |
| Popup එක පෙනෙන්නේ නෑ | `coffeeUrl` හිස්, නැත්නම් browser එකේ counter (1, 3, 8 නොවෙයි) | config බලන්න. Test කරන්න: DevTools Console එකේ `localStorage.clear()` |
| Sidebar එකේ category එකක් හිස් | ඒ category එකට SVG නෑ | Admin එකෙන් upload කරන්න |
| Admin category dropdown හිස් | log වුණාට පස්සේ list එක load වෙලා නෑ | Reload |
| අලුත් පිටු නෑ | build command run කරලා නෑ | `node scripts/build-static.mjs` |
