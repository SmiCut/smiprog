# Golden fixtures

These preserved reference fixtures were exported from SmiCut's original Excel
calculations. Run `node run-golden-tests.mjs` from `apps/web`.

Cached fixtures preserve template output. Recalculated fixtures and the separate
native Excel oracle cover selected recalculated inputs. They do not establish
correctness for every possible input or controller. Do not replace oracle values
with application output merely to make a test pass.

The historical Excel workbooks and Mac-specific Excel automation are retained
internally. All fixtures needed to run the public test suite are included here.

The published v1.0.0 reference set has 57 golden cases, complemented by 153 native
Excel parity cases and 18 A/B cost scenarios outside this folder. Historical
filenames such as `cached` and `recalc` identify evidence types, not release status.
See [the reference map](../../../../docs/calculations/README.md) and
[CNC deviations and verification](../../../../docs/calculations/cnc-motion-and-validation.md).
Selected fixtures remain public under the [publication policy](../../../../docs/publication-policy.md);
original workbooks and internal customer evidence do not become public merely
because a regression example is needed.

## Pipe threads and Fanuc live-tool lathes

The Excel references predate the corrected lathe Z increments and the tapered
thread path. [Reviewed CNC blocks](../cnc-reviewed-corrections.json) record each
affected controller, source program SHA-256, line number, original block and
required replacement. The lathe corrections change only Z motion. The taper
corrections also change the in-plane coordinates and arc centres to follow the
cone through four quarter turns. The checks require every replacement and fail
if even one corrected block reverts to Excel. Feed rates, block numbers, cycle
counts and commands must remain intact.

Five golden cases and 17 native cases use synthetic NPSF, NPT, NPTF or BSPT
diameter and TPI combinations outside the size menus. The test first requires
the production core to reject those inputs. It then replays the historical
programming diameters with a test-only copy of the profile catalogue. That
copy preserves each Excel profile number for tool selection and calculation,
using the manual 55° (BSPT) or 60° (other profiles) TPI geometry. This exercises
the original cutting data and every reviewed CNC block without changing
production code or allowing arbitrary pipe diameters in the app.

The browser test injects the same 17 native inputs into the size-based UI,
including the newly visible NPSF profile. It requires a size validation error,
no candidate tools, no cutting or cost data, no CNC motion and a disabled Copy
button. These rejections count as policy checks and are reported separately
from exact Excel matches.
