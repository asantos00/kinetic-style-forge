# Spatial integrity and untuned subject holdouts

## Freeze the viewpoint, not just the colors

Write down whether the style is a flat elevation/plan, an affine oblique drawing, or actual 3D with a fixed orthographic/perspective camera. Local styling does **not** make an exception to that choice. With projected SVG, derive every point on a connected assembly from a shared basis `origin + x*across + y*depth + z*height`; animate a hinge in local space and project again. Draw surfaces in physically consistent back-to-front order, including for the answering pose. In a true 3D kit the camera can be mathematically consistent while framing, materials, seams or occlusion still obscure where things meet. Never conflate correct camera math with readable spatial structure.

Check parallelism or vanishing behavior as appropriate, cylinders aligned with their shafts, handles attached to their hinges, workpieces crossing the right planes, foreground overlap, contact and anchoring, and framing at both ends plus a mid-pose. Darker edges aren't a substitute for an actual depth cue. Cutaway figures declare which surface is intentionally removed so the viewer doesn't mistake it for a missing supporting part. A fixed detector can find clipping or a broken invariant; it can't grade polish, sense of weight, or what a viewer inferred.

## Run measured spatial checks

Use the optional, dependency-free Node CLI on a calibration object before freeze and on each applicable holdout. Pick where to measure **before** drawing or revising: rest, answer, and at least one intermediate pose where a crossing, order reversal, or contact could fail. Add poses immediately before and after critical events. For discrete or live work, pick an ordered inspection path through the real interaction, and use another file for a different route. The tool does not drive the scene or interpolate between samples.

```sh
node <skill-dir>/scripts/check-spatial.mjs <path-to-spatial-evidence.json>
```

Declare the expected projection/order/contact independently of the observed values. Get observed points, bounds and ranks from the actual capture/renderer path or by measuring the frame, not from code that just repeats the expected answer. Record how you did it in `source`, with enough detail to find the frame or probe. Preserve the input, verdict and intermediate frames with the browser evidence. The release checker does not run this CLI; it still requires its browser and blind-reader evidence.

### JSON input

- `source`: non-blank provenance for the observed and reference data. `poses`: at least three `{id, at, ...}` records with unique IDs; `at` increases strictly from `0` to `1` along the chosen path. It is an inspection coordinate, not necessarily elapsed time or a part angle.
- **Projection:** set `projection.maxError` in your screen units (e.g. CSS px). Supply a `points` list at each pose, with named points (`id`) and measured `screen: [x,y]` in the same viewport. With `projection.basis: {origin,x,y,z}`, each value is a 2D screen vector (the origin is a point); provide `local: [x,y,z]` in a common assembly frame after the part's motion, before projection. The tool computes `origin + x*basis.x + y*basis.y + z*basis.z` for each point and compares Euclidean screen error to `maxError`. For perspective or another non-affine model, omit `basis` and use `expected: [x,y]` instead of `local`; derive that reference point using the one declared camera/projector, independently of the measured `screen`. Pick a fixed datum, spaced witnesses along relevant axes, and moving part anchors where possible. Agreement at the listed points is not proof of a shared projection everywhere.
- **Overlap and order:** put named `parts` in the poses, each with a measured `bounds: [left,top,right,bottom]` for the relevant screen patch. In `overlaps`, give a pair of part names, positive `minArea` (square screen units), and a `frontByPose` entry for every pose ID: the expected front part when the intersection is at least `minArea`, or `null` when it should be below that threshold. Touching edges have zero area. For a changing overlap put different expectations at the relevant poses; for an order reversal name the other front part at the crossing. Where overlap is expected, supply each part's observed `rank` at that pose; larger is nearer. A painter-order witness is appropriate for flat layers; for depth-tested rendering use actual local depth/order evidence, not draw submission order. Bounds are rectangular proxies, not silhouette intersections. Ranks are supplied for named parts or patches, not recovered from pixels. If a pair cannot be represented this way, split it into meaningful patches or inspect it manually.
- **Contacts and clearance:** put `contacts` at the poses you actually measured. Use an `id` naming the two anchors and points `a`, `b` in the same `space`: `screen` (two coordinates) or `assembly` (three coordinates in a common frame). Set exactly one of `maxGap` (at most this distance) or `minGap` (at least this distance). Screen agreement may hide a gap in depth; use assembly points for mechanical contact where available. This is a point-distance check, not collision/penetration or surface contact across a whole patch.

Omit inapplicable check families; a valid file runs at least one family and the CLI reports the others as `not checked`. Example with abstract measurements (not art):

```json
{
  "source": "Example readings from one viewport and assembly probe, compared to the frozen basis and planned crossing.",
  "projection": {"maxError": 0.25, "basis": {"origin": [10, 20], "x": [2, 0], "y": [1, 1], "z": [0, -2]}},
  "poses": [
    {
      "id": "rest", "at": 0,
      "points": [{"id": "slide.tip", "local": [0, 0, 0], "screen": [10, 20]}],
      "parts": {"slide": {"bounds": [9, 19, 12, 22]}, "guide": {"bounds": [15, 17, 18, 21]}},
      "contacts": [{"id": "slide.tip / guide.entry", "space": "assembly", "a": [0, 0, 0], "b": [2, 1, 1], "minGap": 2}]
    },
    {
      "id": "crossing", "at": 0.5,
      "points": [{"id": "slide.tip", "local": [2, 1, 1], "screen": [15, 19]}],
      "parts": {"slide": {"bounds": [14, 18, 17, 21], "rank": 1}, "guide": {"bounds": [15, 17, 18, 21], "rank": 0}},
      "contacts": [{"id": "slide.tip / guide.entry", "space": "assembly", "a": [2, 1, 1], "b": [2, 1, 1], "maxGap": 0.05}]
    },
    {
      "id": "answer", "at": 1,
      "points": [{"id": "slide.tip", "local": [4, 1, 1], "screen": [19, 19]}],
      "parts": {"slide": {"bounds": [18, 18, 21, 21]}, "guide": {"bounds": [15, 17, 18, 21]}}
    }
  ],
  "overlaps": [{"parts": ["slide", "guide"], "minArea": 2, "frontByPose": {"rest": null, "crossing": "slide", "answer": null}}]
}
```

### Improve and recheck

Exit `0` means the supplied checks matched; `1` lists measurement mismatches with pose, witness and suggested fixes; `2` means invalid input or usage. Recheck a projection miss at the fixed datum first: a shared offset points to the viewport/origin; an isolated drifting anchor points to a part transform. For an overlap miss inspect the actual crossing frame, then fix the path/clearance or ordering as appropriate. For a contact miss derive both anchors from the same joint/constraint, or revise travel limits for clearance. Regenerate the observed fields from the new capture and rerun with the original expectations and tolerances; don't make a failed check green by rewriting the expected answer. Keep first-pass misses, and promote recurring misses to shared regression witnesses. If the fix alters the frozen kernel, version it and use fresh holdouts.

Passing only means the **supplied measurements** satisfy these sampled assertions. The CLI does not infer a camera, validate arbitrary image-level perspective or z-order, verify where the numbers came from, or grade legibility. Inspect the actual frames at the intended placement and ask blind readers to explain what connects or passes in front.

## Keep training material and test viewpoints separate

- **Style reference is allowed:** an independently chosen art/material direction and its primitives. Study its construction, then freeze the style spec and renderer. Don't give a style author a competitor's answers for the evaluation subjects. A competitor's images, loops, code or judge critiques of *those holdouts* must not become author inputs. If a target image was supplied by the user for an adaptation task, measure it in a separate image-conditioned evaluation.
- **Text-only holdouts:** predefine several genuinely new subjects of varied complexity. Give fresh authors written briefs and the frozen API/rules, not target images, previous gallery or peer outputs. Log what they could see. Keep any capability gaps or first-pass misses in the record. Don't tune on the same held-out subjects and call the revised results an unseen first-pass score.
- **Blind evaluation:** ask reviewers to name the object, trace a physically connected required process, and identify what changes and why, with no caption or original image. Also ask where perspective or occlusion is misleading. Benchmark results and authoring are different stages; a reference comparison is valid as a regression test, not a substitute for new holdouts.

## Take the placement seriously

A hero/feature visual can have a larger structural silhouette plus truthful hidden internals, but still needs a quiet rest and enough room for affordances. A feature-side setup should survive at 240–320px. An empty state or small onboarding icon (roughly 160px) has a different brief: reduce detail and visual weight, preferably a separate simpler state, and don't assume dense technical art fits. For a complex process, pick one governing action and three clearly separated roles (entry, transformation, output). Use the longer inspection state to reveal supporting mechanism. Never grade it only at the full standalone canvas size.
