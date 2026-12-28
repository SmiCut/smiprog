# CNC motion calculations and verification

SmiProg Online v1.6.0 uses the same CNC calculations in all 23 languages.
See the [reference map](README.md).

## Released scope and historical corrections

Fanuc / ISO IJK covers machining centers and lathes with live tooling.
Heidenhain Klartext covers right- and left-hand vertical milling. The app
blocks Heidenhain lathe output. Verify the generated program for the actual
controller, machine options, work offsets and tool before machining.

For shared speed/feed, diameter overrides and timing, see
[cutting data](cutting-data.md) and [time and cost estimates](time-and-cost.md).


The 2026-10-12 corrections covered axial and tapered machining-center milling.
Version 1.6 corrects Fanuc live-tool lathe Z motion and replaces the tapered
path on both controllers. Radial geometry and feed checks apply to explicitly
selected templates as well as automatic selection.

## Pipe dimensions and CNC availability

NPSF, NPT, NPTF and BSPT (Rc) require a supported size, matching TPI and a
compatible full-profile catalogue cutter. A stored stock outside diameter
can identify a size in an older job. It never sets the programmed path.
The app can show estimated cutting data while CNC remains unavailable.
Re-enter tool measurements after opening a job.

Let `E` be the target workpiece pitch diameter, `Dc` the effective cutter
outside diameter and `Ec` the measured cutter pitch diameter. Dimensions are
in millimetres. Use measurements referred to the same tooth.

- For straight NPSF, `E` is the midpoint of the internal pitch diameter limits
  for the size. The programming diameter is `E + Dc - Ec`. The finishing
  path radius is `(E - Ec) / 2`.
- For NPT, NPTF and BSPT, `E` is specified at the gauge plane. The reference
  tooth is the last full tooth near the shank. Let `b` be its distance from
  the tip and `g` the gauge plane depth from the face, positive into the part.
  At the deep end of the finishing orbit the tooth depth is
  `z = threadLength - b - leadRise`. The programming diameter is
  `E - (z - g) / 16 + Dc - Ec`. Safety distance affects the rapid moves
  independently of the tooth's position relative to the workpiece.

The app requires a positive measured pitch diameter below both `Dc` and `E`,
with `0 < Dc - Ec < pitch`. Tapered threads also require a positive tooth
distance within the cutting length and a gauge depth from zero up to, but
excluding, the thread length. The default gauge depth is zero for NPT and
NPTF and half a pitch for BSPT.

## Axial loops and flank infeed

Let `P` be the program pitch, `L` thread length, `S` safety distance, `N`
the number of axial cycles and `A` the programmed axial step. The lead rise
is `h = round(P / 8, 3)`. A complete radial pass moves
`T = 2h + round(P, 3)` along Z, including entry and exit.

For adjacent diameters `d[i]` and `d[i+1]`, the flank shift is
`c[i] = (d[i+1] - d[i]) / 2 × tan(halfAngle)`. Round to 0.001 mm,
assigning the remainder to the last transition so the shifts sum to the
rounded total `C` from first to last diameter. The profile half angle is
27.5° for G and BSPT, 40° for Pg and 30° for the other profiles.

| Programmed quantity | Right-hand | Left-hand |
| --- | --- | --- |
| Starting depth `D` for a first move of `-D` | `L + S - C` | `L + S - C - T` |
| Z between radial passes | `-T - c[i]` | `+T - c[i]` |
| Final Z for normal and tapered passes | `L + S - T` | `L + S` |
| Z closing each axial loop | `A + C - T` | `A + C + T` |
| Final Z after all axial loops | `D - N × A` | `D - N × A` |

Each axial loop restores the flank shift at bore center and advances by
exactly `A`. The complete Z sum is `-D + N × A + (D - N × A) = 0`, within
block rounding. Explicit axial templates use their actual radial pass count.

The native Excel `heidenhain-axial-length-100` example (diameter 16, pitch 4,
length 100, cutter 11, cutting edge 8, three radial and ten axial passes) used:

`-101.376 + 10 × 7.376 + 22 = -5.616 mm`.

The corrected cycle closes with `+3.624` instead of `+3`, and the final rapid
is `+21.376` instead of `+22`:

`-101.376 + 10 × 8 + 21.376 = 0 mm`.

The preserved Fanuc Excel reference has the same original drift. The tests
check each cycle's spacing as well as the final position.

### Fanuc live-tool lathe

The old lathe post reused the two-pass flank shift at every transition.
One radial pass has no transition. Two passes have one transition. Three
passes need two different shifts because the radial stock changes differ.
The milling post already used individual shifts. The normal, axial and
tapered lathe templates now use the actual pass diameters for both hands.

In the M42 × 1.5 test with a 30 mm length and 2 mm clearance,
`T = 1.876` mm and `C = 0.234` mm. The right-hand normal template gives
the following incremental Z moves.

| Move | Previous lathe (mm) | Corrected lathe and mill (mm) |
| --- | ---: | ---: |
| First to second pass | −2.029 | −2.017 |
| Second to third pass | −2.029 | −1.969 |
| Residual Z after return | −0.072 | 0.000 |

The corrected shifts are 0.141 and 0.093 mm. The program reaches the intended
depth on the finishing pass before returning to its initial Z position.

Micro templates repeat a full turn `N` times at each radius. Fanuc live-tool
micro programs use the actual template pass count for the initial compensation
and `U = 2h + N × round(P, 3)` for the travel. This matches the rounded Z
command executed on every turn. With `B = round(L + S - C, 3)`, right-hand
programs start with `-B`, move `-U` between passes and finish with `B - U`.
Left-hand programs use `-(B - U)`, `+U` and `B` respectively. Each radial
pass starts at the same depth.

## Tapered milling

Fanuc XY, Fanuc XC in polar interpolation and Heidenhain Klartext now share
one path. A 1:16 diameter taper changes radius by 1:32. Let `p = 25.4 / TPI`
before rounding. For a pass diameter `d` with remaining flank shift `F`,
the deep reference radius is `R = (d - Dc) / 2 + F / 32`. The finishing
pass has `F = 0`.

1. For stations `k = 0…4`, the ideal rise is `z[k] = k × p / 4` and the
   ideal radius is `R + z[k] / 32`. Round cumulative Z positions to 0.001 mm
   before subtracting successive positions. The four increments sum to one
   rounded pitch. Left-hand cutting visits the same depths in reverse order.
2. Round the midpoint `R + p / 64` and half-change `p / 64` separately
   to 0.001 mm. Their difference and sum give the deep and shallow radii.
   Round intermediate radii to the nearest 0.002 mm step from the deep radius.
   The common spacing keeps the arc centers on the 0.001 mm output grid.
3. Traverse the cardinal directions +X, +Y, −X, −Y, +X. For each chord
   `(dx, dy)` use `I = (dx - dy) / 2` and `J = (dx + dy) / 2` to obtain a
   counterclockwise 90° arc. Fanuc XC uses C for the second coordinate.
   Klartext emits the same incremental centers with `CC` and `CP IPA+90`.
4. Use separate entry and exit quarter arcs sized to the corresponding
   endpoint radii. The straight lead absorbs any odd micrometre so that
   X and Y or C return to bore center before a rapid Z move.

The four cutting arcs approximate a conical helix between the five stations.
The station tolerance below applies at those programmed points.

## Rejected pass combinations

For each radial pass diameter `d` and cutter diameter `Dc`, the post checks
the following quantities before generating motion.

- Nominal lead radius `round((d - Dc) / 4, 3) > 0`.
- Rounded center feed `round(feedAtThreadDiameter × (d - Dc) / d) > 0`.
- Rounded lead feed `round(centerFeed / 2) > 0`.
- Positive rounded spindle speed.

An invalid pass blocks CNC output even when the final thread diameter is
larger than the cutter. Changing to fewer radial passes or a smaller cutter
may resolve a geometry failure. The app can still display calculated data
with the CNC availability flag set to false.

## Independent checks and Excel comparison

Run `npm run test:cnc-motion`. Independent command readers execute the emitted
Fanuc and Klartext subsets, including loops, incremental coordinates and arcs.
They check the programmed path. Actual controller behavior, physical tool
compensation, collisions and thread fit require separate verification.

- Production calculations cover all seven NPSF targets and invalid size,
  measurement and tool combinations. The Fanuc lathe matrix checks 450 cases
  spanning both hands and one to three passes, including obsolete rows that
  must remain blocked. Synthetic measurements exercise the formulas.
- Nine NPT, NPTF and BSPT samples exercise both hands, all three pass counts
  and all three supported machine/post combinations. The tests compare arc
  endpoints, return to bore center and the 1:32 radial change. At the five
  finishing stations, the radius must match the geometric target within
  0.001 mm. Separate tests vary thread depth, tooth position, clearance and
  cutter outside diameter.
- The historical Klartext matrix exercises 21,926 inputs per hand across
  519 catalogue tools, custom tools, 30 materials and eight profiles.
  Of 43,852 postprocessor cases, 43,700 close Z within 0.001 mm and 152
  fail boundary checks. Synthetic pipe diameters are first checked for
  blocked CNC output in production, then replayed in isolation for motion
  coverage. These counts describe the historical matrix only.

The 57 golden fixtures and 153 native Excel cases retain their original
values. [Reviewed corrections](../../apps/web/tests/cnc-reviewed-corrections.json)
specify the controller, reference-program SHA-256 and exact before/after
blocks. Each replacement is mandatory. A regression to an original, incorrect
motion fails the comparison. The separate display rules cover signed
Heidenhain axes and Excel floating-point formatting.

The native comparison and browser check each cover all 153 cases. Of those,
103 match exactly and 50 use documented changes, including 17 synthetic
pipe cases. The production app rejects these raw dimensions. The direct
comparison additionally replays the programming diameters through a test-only
profile catalogue to verify the expected cutting data and CNC blocks.
See the [fixture policy](../../apps/web/tests/golden/README.md).


## Heidenhain left-hand milling (v0.1.2)

Left-hand output follows the established Fanuc milling strategy with M3 spindle,
counterclockwise arcs (`IPA+`, `DR+`), `RL` radius compensation and negative
incremental Z during each helical cut. This is the downward climb-milling
strategy for a right-hand cutter.
The internal-thread helix table in the [HEIDENHAIN iTNC 530 manual, section 6.5](https://content.heidenhain.de/doku/tnc_guide/pdf_files/iTNC530/340490-01/en/533_190-20.pdf)
identifies the combination Z− / DR+ / RL as left-hand.

Normal, axial and tapered programs use the same start depth, inter-pass offsets
and final retract formulas as Fanuc milling. In micro programs, let
`U = round(2h + N × P, 3)` and `B = round(L + S - C, 3)`. Left-hand
initial depth is `B - U`, inter-pass retraction is `+U`, and the final
retract is `+B`. All helix increments are negative.

Tests compare all twelve left-hand templates (normal, axial, micro and tapered
with one, two and three radial passes) against Fanuc's programmed Z increments,
relative arc-center offsets, feeds, compensation and loop controls. The
independent Klartext reader executes both hands and checks signed helicity,
loop termination, positive radii/feeds, center returns and Z closure. Browser
tests cover selecting left-hand, rendered CNC, copying and switching back to
right-hand on desktop and mobile.

The Excel references cover right-hand output. Left-hand verification uses
the independent command reader and controller comparison.

## Laser-marked cutter diameter

Step 8 starts with the selected tool's catalogue diameter. Entering the
laser-marked diameter overrides only cutter diameter: article, cutting length,
flutes and tool link remain those of the selected catalogue tool. The effective
diameter is used in spindle speed, feed, path-radius and CNC calculations for
both posts and thread hands. Comma and point decimal separators are accepted.
Empty, nonnumeric, nonpositive and above-catalogue entries block CNC output.
The upper limit applies only to the catalogue diameter field, not custom tools.
Initial and reset values are displayed with a decimal comma. Tool changes
(including automatic selection after thread changes) and Reset restore the
catalogue diameter. Custom tools retain their separate dimension inputs.
