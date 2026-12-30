# Development and verification

## Sources

- `apps/web/index.html`, CSS and `js/app.js`: browser interface
- `apps/web/js/core.js`: calculation and CNC program logic
- `apps/web/data/smiprog-data.js`: tool, material, thread, post and price data
- `apps/web/data/tool-prices.csv`: editable reference prices
- `apps/web/i18n/translations.csv`: text source for all 23 languages
- `apps/web/tools/build-translations.mjs`: generates language JSON and bundled dictionaries
- `tools/build-app-files.mjs`: shared static source preparation
- `tools/build-single-html.mjs`: complete HTML distribution

Use `npm test` for the preserved golden fixtures, native Excel parity cases,
comparison-policy tests, native Excel cost scenarios, language packaging and
CNC motion checks. Use `npm run test:browser` for the UI, pipe measurements,
job compatibility, material selector mocks, Excel parity in the browser and
comparison cost UI. No live AI calls are needed for these checks.
`npm run verify:compare-layout` checks all 23 languages at desktop, tablet and
phone sizes, including narrow WordPress columns inside wider browser windows.
Compare's workspace responds to its available container width; its setup button
stays beside the note except on portrait phones up to 560 px.

Compare shows list prices and the net-price row in both EUR and SEK.
Two mirrored percent fields edit one shared discount, including when users
enter their own tool prices. Empty fields show blue dashes. A positive valid
discount applies immediately and greys out the original prices. Zero uses the
original prices. Use matching fixed currency/percent suffixes inside the inputs,
not placeholders that disappear while typing. Keep them visible after editing,
clearing, resetting and reloading, with space reserved beside the numeric value.
Preserve matching input sizes and the Swedish `kr` currency suffix.
All editable result values have compact restore buttons when overridden.
Apply the same behavior to desktop rows and mobile result cards.
Round discounted tool prices to two currency decimals before calculating costs.
Validate 0-100%, including fractional values; an invalid active discount must not
produce usable cost results. Clearing either field restores undiscounted prices
and clears both fields. Persist the shared discount like the existing own prices.
All locales must use the neutral prices wording, without catalogue qualifiers,
and omit the redundant tool-life/machine-cost footer.

## Preserve the complete interface when publishing

Build every locale from this shared source, never by reusing an old standalone
HTML or a separate Compare prototype. Before replacing a website's entire app
block, verify both Internal Thread Milling and Compare.

- Keep the three info buttons for cutter diameter, safety distance and CNC
  verification; help must work with pointer, keyboard and touch.
- Safety distance belongs inside CNC Program. Tool selection is step 7, marked
  diameter is step 8, and custom dimensions are steps 8-10.
- For NPSF, NPT, NPTF and BSPT, keep the cutter pitch measurement separate
  from the marked outside diameter. Retain the additional tooth and gauge
  fields for tapered threads. Check that opening a job clears measurements,
  unsupported sizes block CNC, and Compare identifies estimates.
- Preserve compact tool metrics, full-width thread length where appropriate,
  localized help, Metric fine naming, and the latest inline Compare discounts.
- Run `npm test`, `npm run verify:compare-discount`,
  `npm run verify:main-layout` and `npm run verify:compare-layout`.
  Main-layout tests use Chromium and WebKit; install both Playwright engines.
- Back up the website content, replace only the app block, and verify the live
  result. Keep unrelated catalogue tables and page text intact.
- Commit source, translations and regression tests together. Record the exact
  published HTML checksum and do not leave production-only layout edits in a
  separate working copy.

The fixture set contains 57 golden cases, a 153-case native Excel matrix and 18
native Excel A/B cost scenarios. Preserve the original reference results.
Keep historical workbooks and internal audit working files private.

## Browser setup

Install dependencies and browser engines with the developer setup commands
below. Browser verifiers use local Playwright with Chromium and WebKit.
Verifiers supporting `CHROME_PATH` can use an installed Chrome executable.
Screenshots and temporary reports stay in ignored `tmp/` directories.

## Website embedding and Material Selector

All calculations, price data and CNC generation run client-side. The package
includes its selected locale and an MIT license copy. There is no SmiProg
server or API key required for the calculators.

The optional Material Selector calls SmiCut's separately hosted service at
`https://smicut-material-selector-production.up.railway.app/api/chat`.
`SmiProgConfig.materialSelectorApiUrl` can point to a compatible backend; configure
it before scripts load. Keep the shared request contract, language codes and
canonical material keys stable. Service access is separate from MIT licensing.

For SmiCut-hosted access, follow [the website approval guide](../MATERIAL_SELECTOR.md).
Website approval requires no browser API key and no changes to the default service
URL. The existing short-term limit is 30 requests per minute per IP address.

Keep widget CSS scoped under `#smiprog-app`; see [the embedding guide](website-embedding.md).
Changes to calculations require updated technical documentation, relevant tests
and a review of the controller/post scope. Heidenhain has `released` status for right- and left-hand vertical milling.
Its machine scope excludes lathe live-tool output, which remains blocked.
`released` denotes product availability; it does not assert a named person
reviewed it or that it was tested on a physical machine.

## Independent language distributions

`npm run build:html` generates one complete HTML file for each of the 23 configured
locales. `npm run build:languages` first generates dictionaries from the CSV and
also generates developer multi-file static packages and local review pages.
These commands do not publish a release. There is no PHP adapter or app-specific plugin. Each locale
includes its selected dictionary and English fallback from the shared source.

Use `npm run test:languages` for package integrity and `npm run verify:languages`
for desktop/mobile loading, selected locale, Material Selector language, image
loading and CNC output. Add translated dictionaries before adding new locale
codes to `tools/build-language-packages.mjs`.

See [language maintenance and review](languages.md) for the complete workflow,
regional codes, material-category rules and Compare currency behavior.

## CNC motion regression checks

See [CNC motion calculations and verification](calculations/cnc-motion-and-validation.md)
for the v1.6 Fanuc live-tool lathe Z corrections, the shared taper geometry
and the relationship between the field 8 cutter diameter and workpiece major diameter.

- `npm run test:cnc-motion` checks normal, axial, micro and tapered motion.
  Tests trace actual pass depths and axial loop spacing as well as the final
  position. Taper checks compare Fanuc XY, Fanuc XC and Heidenhain Klartext
  with both thread hands. The historical boundary matrix exercises 43,852
  postprocessor inputs. Separate tests cover supported pipe sizes and missing,
  mismatched or obsolete inputs in the production core.
- `npm run test:golden`, `npm run test:excel-parity` and
  `npm run test:parity-policy` preserve the Excel programs. Record reviewed
  motion changes by exact reference hash and before/after block in
  `apps/web/tests/cnc-reviewed-corrections.json`. The policy rejects a
  partial or full reversion to an incorrect block.
- `node apps/web/verify-excel-parity.mjs` exercises every native case in
  the browser, including NPSF. In v1.6, 103 cases match exactly and 50
  include documented changes. The latter include 17 synthetic pipe inputs
  that must be rejected. The [fixture policy](../apps/web/tests/golden/README.md)
  explains the additional isolated replay in the direct tests.
- `node apps/web/verify-pipe-threads.mjs` checks CNC and Copy availability,
  measurement resets, print preview, v1 job handling and Compare in Chromium
  and WebKit. Both browser commands run as part of `npm run test:browser`.

## Tool images

Runtime tool images use optimized WebP files; original PNGs are kept outside the
app package. See [image settings, Retina sizing and rebuild instructions](tool-images.md).

## Complete HTML downloads

`npm run build:html` creates `dist/downloads/smiprog-<locale>.html` for all 23 languages and checksums.
The builder uses the released locales and shared minified sources. Scripts and
styles are inline; each WebP/SVG is stored once in an embedded asset dictionary.
Static and dynamically selected tool images use that dictionary. The external
Material Selector contract and endpoint remain unchanged. Full MIT and icon
notices are embedded. Original source files remain the place for development.

`npm run verify:html` opens a copy in an isolated temporary folder with networking
disabled. It verifies all embedded images, desktop/mobile layouts, CNC parity with
the source for both controllers and thread hands, diameter overrides, copying,
input validation and Compare. It also mocks the external Material Selector request.

Publish the complete HTML and `SMIPROG-SHA256SUMS` as release assets. The public
README links to the latest HTML. Paste the exact file contents into a raw HTML
block for direct embedding, or open it as a standalone file. The artifact contains
scoped styles, widget markup, inline scripts, images and license notices.

The legacy `build:wordpress` and `verify:wordpress` script names are compatibility
aliases for the existing CI workflow only: they build/test the complete HTML and
never create a plugin. Historical release assets remain historical downloads.

## Developer setup and editable prices

Use Node.js 20 or later:

```bash
npm ci --ignore-scripts
npx playwright install chromium webkit
npm test
npm run test:browser
npm run verify:html
```

Reference prices are editable in `apps/web/data/tool-prices.csv`. After editing:

```bash
cd apps/web
node tools/update-tool-prices.mjs --import
```

Rebuild and test the app after price changes. Prices are public reference values,
not confidential distributor information or current quotations.

## Documentation map

See [the documentation index](README.md) for user guides and technical references.
Contribution and private security-reporting instructions are in `.github/`.
The [Website embedding guide](website-embedding.md) is in `docs/`.

## Reference maintenance and publication

Use the [calculation reference map](calculations/README.md) when changing formulas,
CNC templates, overrides, timing or Compare. Update affected examples and the
reviewed release/date together with code. Preserve immutable reference fixtures
and list intentional CNC deviations explicitly.

Follow the [publication policy](publication-policy.md) for source, workbooks,
fixtures and release assets. Public branches are not a confidential review area.
The original Excel workbooks and audit working files remain private; the selected
public fixtures and image originals support reproducible tests and builds.

The current release baseline is v1.6.2 across all 23 languages. Complete HTML
files support downloads and direct embedding. Standalone and embedded checks
run at desktop and mobile widths. Historical version labels in technical
documents record when a change was introduced.
