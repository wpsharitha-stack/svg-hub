# SVG Hub: සැකසීමේ මාර්ගෝපදේශය

Cloudflare Pages + D1 + R2 භාවිතා කරන නොමිලේ SVG library එකක් සහ Color Palette Generator එකක්.

## ෆෝල්ඩර ව්‍යුහය

```
svg-hub/
├─ public/              ← වෙබ් අඩවියේ පිටු (HTML, CSS, JS)
│   ├─ index.html       ← SVG library
│   ├─ palette.html     ← Color palette generator
│   ├─ about / privacy / contact.html   ← AdSense සඳහා අත්‍යවශ්‍යයි
├─ functions/api/       ← Cloudflare Pages Functions (backend)
│   ├─ svgs.js          ← list + search
│   ├─ file/[id].js     ← thumbnail පෙන්වීම
│   └─ download/[id].js ← download + ගණන් කිරීම
├─ schema.sql           ← D1 table එක
└─ wrangler.toml        ← Cloudflare config
```

## පියවර 1: ස්ථාපනය (එක් වරක් පමණි)

Node.js ස්ථාපනය කර තිබිය යුතුයි (nodejs.org). ඉන්පසු VS Code terminal එකේ project folder එක ඇතුලේ:

```bash
npx wrangler login
```

Browser එක open වෙලා Cloudflare එකට allow කරන්න.

## පියවර 2: D1 database එක හදන්න

```bash
npx wrangler d1 create svg-hub-db
```

Output එකේ `database_id = "xxxxxxxx-...."` කියලා පේනවා. ඒක copy කරලා `wrangler.toml` එකේ `PASTE_YOUR_DATABASE_ID_HERE` වෙනුවට දාන්න.

ඊළඟට table එක හදන්න:

```bash
npx wrangler d1 execute svg-hub-db --remote --file=schema.sql
```

> ⚠️ `schema.sql` එකේ මුලින්ම `DROP TABLE` තියෙනවා. ඒක run කරන හැම වෙලාවකම table එක මැකිලා data ඔක්කොම යනවා. එක් වරක් පමණක් run කරන්න. පස්සේ SVG එකතු කරන්න `INSERT` විතරක් පාවිච්චි කරන්න.

## පියවර 3: R2 bucket එක හදන්න (SVG ගොනු තියාගන්න)

```bash
npx wrangler r2 bucket create svg-hub-files
```

> R2 සක්‍රිය කරන්න Cloudflare dashboard එකේ R2 පිටුවට ගිහින් payment method එකක් (card) දාන්න ඕන වෙයි. නොමිලේ සීමාව ඇතුලේ ගාස්තුවක් අය වෙන්නේ නෑ. ඒත් card එක ඉල්ලනවා.

## පියවර 4: SVG ගොනු upload කිරීම

හැම SVG එකකටම:

```bash
npx wrangler r2 object put svg-hub-files/simple-heart.svg --file=./my-svgs/simple-heart.svg --content-type=image/svg+xml --remote
```

ඉන්පසු database එකට row එකක් දාන්න:

```bash
npx wrangler d1 execute svg-hub-db --remote --command "INSERT INTO svgs (title, category, tags, description, file_key) VALUES ('Simple Heart', 'Shapes', 'heart,love', 'A clean heart shape.', 'simple-heart.svg')"
```

`file_key` එක R2 එකේ දාපු ගොනුවේ නමට හරියටම සමාන වෙන්න ඕන.

## පියවර 5: ඔබේ පරිගණකයේ test කරන්න

```bash
npx wrangler pages dev public --d1=DB --r2=BUCKET
```

`http://localhost:8788` ට ගිහින් බලන්න. Local database එක හිස් නිසා local test එකට:

```bash
npx wrangler d1 execute svg-hub-db --local --file=schema.sql
```

## පියවර 6: GitHub + Cloudflare Pages deploy

1. GitHub එකේ අලුත් repository එකක් හදලා මේ ෆෝල්ඩරය push කරන්න.
2. Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git** → repo එක තෝරන්න.
3. Build settings:
   - Framework preset: **None**
   - Build command: හිස්
   - Build output directory: `public`
4. Deploy කළාට පස්සේ **Settings → Bindings** (හෝ Functions) වලට ගිහින්:
   - **D1 database binding**: නම `DB`, database `svg-hub-db`
   - **R2 bucket binding**: නම `BUCKET`, bucket `svg-hub-files`
5. Binding දාලා ඉවර වුණාම **Deployments** වලින් නැවත deploy (retry) කරන්න.

`wrangler.toml` එක තියෙන නිසා සමහර විට binding ස්වයංක්‍රීයව ගන්නවා. නැත්නම් ඉහත පියවර 4 අතින් කරන්න.

## පියවර 7: Domain එක සම්බන්ධ කිරීම

Pages project එකේ **Custom domains** → **Set up a custom domain**. Cloudflare එකෙන්ම domain එක ගත්තොත් DNS ස්වයංක්‍රීයව සැකසෙනවා.

## පෙර දැනගන්න ඕන ප්‍රශ්න සහ විසඳුම්

| Error / ගැටලුව | හේතුව | විසඳුම |
|---|---|---|
| `Cannot read properties of undefined (reading 'prepare')` | D1 binding එක නැහැ | පියවර 6 හි 4 වන කොටස (binding නම හරියටම `DB`) |
| `Cannot read properties of undefined (reading 'get')` | R2 binding නැහැ | binding නම `BUCKET` ද කියලා බලන්න |
| අඩවියේ "Could not load designs" | API error එකක් | browser එකේ F12 → Network → `/api/svgs` ක්ලික් කරලා response බලන්න |
| පින්තූර පේන්නෑ, 404 | R2 එකේ ගොනුව නැහැ, නැත්නම් `file_key` වැරදියි | `npx wrangler r2 object get svg-hub-files/NAME.svg --remote` |
| `no such table: svgs` | schema run කරලා නැහැ | පියවර 2 හි `--remote` command එක |
| `wrangler login` ඇරෙන්නෑ | browser එක auto-open වෙන්නෑ | terminal එකේ පෙනෙන link එක අතින් copy කරන්න |

වෙනත් error එකක් ආවොත් screenshot එක එවන්න.

## AdSense සඳහා පෙර සූදානම

- ඔබේ ඊමේල් ලිපිනය `contact.html` එකේ දාන්න (දැන් `YOUR-EMAIL@example.com`).
- අවම වශයෙන් SVG 30-50ක් සහ category කිහිපයක් දාන්න.
- Palette පිටුවට ඉංග්‍රීසි ලිපි 3-5ක් එකතු කරන්න (මම ලියන්නම්).
- අනුමැතිය ලැබුණාම `index.html` සහ `palette.html` වල `ad-slot` div වලට AdSense code එක දාන්න.
