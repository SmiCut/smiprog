# Cutting data and tool inputs

Updated for SmiProg v1.6.4. See the [reference map](README.md).

## Inputs and effective tool

The core takes process, controller, thread profile/hand, material, thread diameter,
pitch or TPI, thread length, safety distance and selected tool. Compare calculates
two tool scenarios with common operation inputs and separate tool/cutting overrides.
Catalogue candidates are selected by `filterTools`; custom dimensions are a
separate path. Keep the catalogue rules and canonical material IDs in the source.

New Milling and Compare calculations start at 10 mm thread length. Keep
the actual length on import, when copying a setup or when the user edits
a field. If no cutter fits, retry catalogue selection without the length
requirement for diagnostics only. Report the number of otherwise eligible
cutters and the longest permitted thread across them, including any
article-specific limit. Equality is allowed. Never shorten the entered length
or use these diagnostic candidates for CNC, cutting data or cost calculations.

For the metric profile (`excelId = 1`), program pitch P is the entered mm pitch.
Other profiles convert TPI to `round(25.4 / TPI, 3)` mm. Diameter and length must
be positive; safety distance must be nonnegative. The cutter must be smaller
than the thread diameter, and every actual CNC pass must also pass geometry checks.

Adjusting field 8 changes only the cutter diameter. Article, cutting length,
flutes and product link remain those of the selected tool. Empty,
invalid, nonpositive or above-catalogue diameter blocks CNC in the interface.
Tool changes/reset restore the catalogue value. Custom tools use their own
complete geometry instead of this catalogue-only upper bound.

## Speed and feeds

Let Dc be effective cutter diameter (mm), D thread diameter (mm), z flutes,
Vc effective cutting speed (m/min) and fz effective feed/tooth (mm/tooth).

```
n = round(Vc × 1000 / (pi × Dc))             # rpm
Vthread = round(fz × z × n)                 # mm/min
Vcenter = round(Vthread × (D - Dc) / D)      # mm/min
```

Rounding happens at each step, as in the current core; do not substitute an
unrounded spindle speed when reproducing reference results. Valid positive
speed/feed overrides replace recommendations. The effective marked diameter
therefore influences spindle speed, feeds, path geometry, timing and CNC.

Recommended fz uses the material feed factor, cutter-diameter floor lookup
`F3_TABLE`, the appropriate geometry matrix and radial-pass factor (1, 1.6 or 2
for one, two or three passes). Geometry considers thread height `0.54 × P`,
effective cutter diameter, available cutting length and the applicable edge-length
factor; the designated pipe profiles apply a 0.67 factor. Micro tools use their
separate geometry matrix. See `getGeometryFactor`, `getMicroGeometryFactor` and
`getFeedPerTooth` for exact lookup boundaries and constants.

## Internal pipe threads

The authoritative rows are in `SmiProgCore.pipeTables`. Field 4,
**Thread diameter (mm)**, displays the
theoretical major diameter at the gauge plane rounded to 0.001 mm. Calculation
retains source precision. Profile, size and TPI identify the row. The nominal
stock OD remains a catalogue filter and v1 job key. Existing G and PG dimensions
retain their prior meaning.

- **NPSF** is straight. Use the midpoint of the two inch pitch limits multiplied
  by 25.4, for seven sizes through 1 inch. For 1/8–27 the target is 9.42213 mm.
  The minimum major diameter 9.929 mm and the nominal stock OD 10.287 mm
  describe different dimensions. Neither supplies the tool path.
- **NPT and NPTF** use E1 in inches multiplied by 25.4 at the reference plane.
  Depth defaults to zero at the part face. Check the reference plane on chamfers.
- **Rc (BSPT)** uses ten ISO 7-1 rows with a default gauge depth of half a pitch
  inside the face. The user can enter a different verified gauge reference.

SmiProg uses the theoretical major diameter of the workpiece paired with
the effective cutter outside diameter dL in field 8. For NPSF, use the
laser-marked diameter when available. For NPT, NPTF and Rc, start with the
catalogue diameter at the last full tooth nearest the shank.
No inverse laser calibration or cutter pitch diameter input is used.
Let P = 25.4 / TPI before rounding. At the gauge plane the major diameter D is

- NPSF and NPTF use `D = target + √3 × P / 2 − 25.4 × (fmin + fmax)`.
  Here fmin and fmax are the radial root truncation limits in inches from
  [ASME B1.20.3 Figure 2](https://law.resource.org/pub/us/cfr/ibr/inc/asme/asme.b01.20.3.1976.pdf#page=16).
  For 27 TPI they are 0.0035 and 0.0052. At NPSF 1/8 the result is
  10.01585538 mm. Selecting the midpoint is an engineering choice within
  the standard's limits. The standard does not prescribe a single program.
- NPT uses the basic major diameter `D = target + 0.8 × P`.
- Rc uses the tabulated basic major diameter at the gauge plane.

For straight NPSF use Dprog = D. For tapered threads, let L be thread length,
t the distance from tip to last full tooth near the shank and q the rounded
lead-in rise. At the deeper end of the finishing orbit the depth x = L − t − q
is positive into the part. Use `Dprog = D − (x − gaugeDepth) / 16`.
The nominal finishing radius is `(Dprog − dL) / 2`. Both hands reference
the same lower end. See [post validation](cnc-motion-and-validation.md).

When comparing with SmiProg Excel, field 4 gives D for straight NPSF.
For a taper use Dprog at the reference tooth. The UI shows three decimals
while the calculation keeps full precision. Differences at rounding
boundaries and different postprocessors can affect the generated motion.
The saved job uses the nominal size key. On import the named size and TPI
must match before accepting its nominal key, old displayed pitch diameter
or current displayed major diameter.

Use a matching full-profile catalogue tool and verify the value in field 8.
The tapered reference tooth must lie within the cutting length and the gauge
depth must be in [0,L). The catalogue conflict for XB1616E22_14NPT_AC
restricts it to NPT 3/4 and L ≤ 22.68 mm pending confirmation. Retired sizes
and inconsistent jobs require reselection. Taper references are session-only.
Recheck them after opening a job, changing size, article or marking.

References include [ASME B1.20.3, tables 3 and 6](https://law.resource.org/pub/us/cfr/ibr/inc/asme/asme.b01.20.3.1976.pdf#page=20),
[ASME B1.20.1, table 2](https://law.resource.org/pub/us/cfr/ibr/inc/asme/asme.b01.20.1.2013.pdf#page=12),
[ISO 7-1 §3.3](https://cdn.standards.iteh.ai/samples/20819/7860e4c71b9647f68baf76cd62d6e320/ISO-7-1-1994.pdf#page=3)
and [SmiCut's measurement guidance](https://smicut.com/en/thread-milling-faq/).
Confirm applicable drawing and standard revisions, tool geometry, machine
simulation and gauging before production. The pitch midpoint is a planning
target and does not establish conformance of the crests, roots or seal.

## Passes

For non-micro tools, load = material feed factor × geometry factor:

| Load | Recommended radial passes |
|---|---:|
| >= 0.55 | 1 |
| >= 0.35 and < 0.55 | 2 |
| < 0.35 | 3 |

Micro tools default to one radial pass. Valid own radial passes select 1–3 and
change the recommended feed-per-tooth pass factor unless feed is also overridden.
These are thread-milling rules, not SmiCalc's FourCut thread-turning reduction.

Normal axial passes use usable edge length `edge + 0.001`, axial move
`max(1, floor(usable / P)) × P`, and increment the count when thread length reaches
each threshold, up to the implemented limit of ten. This is a model limit, not
a promise that arbitrary extra-long threads are suitable. Micro tools are type 2
or have rounded cutting length equal to rounded P; their axial revolution count
is `max(1, floor(length / P - 0.001) + 1)`.

## CNC availability and output

A final thread diameter larger than the cutter is not sufficient: intermediate
radial passes can still have an impossible lead radius or rounded zero feed.
The [CNC reference](cnc-motion-and-validation.md) describes rejection rules,
controller scope and the normal, axial, micro and tapered template families. Cutting data may be
available while CNC generation is blocked; do not interpret an available estimate
as approval of the machine program.

The interface shows recommendations alongside own values. Copying uses the
current calculated output. Calculator and Compare browser verifiers exercise
resetting, marked diameter, invalid input and copying. See [time/cost](time-and-cost.md)
for precision and assumptions used after the cutting-data calculation.
