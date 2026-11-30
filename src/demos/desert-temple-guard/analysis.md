# Image analysis — desert-temple-guard (hooded desert guard, carved mask)

Layered observation per `grimoire/intake/image_analysis.md`, written from agent vision on the plates
before the GLB was generated. Route: GLB-mediated (`glb_character_pipeline`), after the
girl-character-3 / leesin worked examples.

## 0. Source plates

| Plate | View | Status | What it resolves |
| --- | --- | --- | --- |
| `file_…911081…png` | front, full body, A-pose | **locked design** (AI concept, 1254²) | proportions, front layer order, colour authority |
| `file_…67d882…png` | mask close-up | design close-up | mask carving: slit eyes, vertical grille |
| `file_…c1a881…png` | hood/torso | design close-up | hood depth, cowl drape |
| `file_…e60082…png` | chest panel | design close-up | silver trim, cream centre panel |
| `file_…788081…png` | belt | design close-up | black oval buckle, hooks, tabs, woven skirt panel |
| `file_…327882…png` | boots | design close-up | lacing, folded tops |
| `plates/back_try1.png` | rear | **INFERRED** (ChatGPT image gen) | coat tail, rear belt/pouches, hood back |
| `plates/right_try1.png` | character's LEFT side (faces image-left) | **INFERRED** | profile, coat tail depth |
| `plates/left_try1.png` | character's RIGHT side (faces image-right) | **INFERRED** | profile |
| `plates/front34_try1.png` | front 3/4 (solved yaw ≈50° toward +X) | **INFERRED** | mask/hood depth |

Profile labels were swapped by the image model: the file named `left` shows the character's right side.
Resolved by geometry, not by name: the mesh's +X (character's left, `forge/_shared/chirality.py`)
silhouette scores IoU 0.8648 against `right_try1` and only 0.6929 mirrored.

## 1. Classify
Stylised-photoreal game character, humanoid, ~7.3 heads, symmetric A-pose. `primaryDomain: character`,
complexity complex (garment stack). Masked: no face likeness exists to fit.

## 2. Macro → meso → micro
- Macro: deep hood + cowl; torso in jerkin; two abducted arms; coat tails to mid-shin; two legs in tall boots.
- Meso (outermost last): dark undersuit at the hood opening → cream linen undercoat + tails → rust leather
  jerkin with cream centre panel → cream cowl → belt stack (buckle, hooks, tabs, woven leather skirt).
- Micro: carved mask grille and slits; silver trim on jerkin seams; boot lacing; bracer straps. All of
  these are below or near the 4 mm surface cell and carried only as projected colour, not geometry.

## 3. Materials (PBR terms)
cream linen (rough dielectric) · rust leather (mid rough, broad highlight) · dark knit (very rough) ·
brown boot leather (mid-low rough) · carved tan/gold mask (lower rough, slight metal) · silver trim
(metallic; NOT represented — below the cell).

## 4. What no plate can show
Soles, inner coat tails, inside the hood around the mask, palms. The GLB fills these generatively; they
are inferred, and their colour came from neighbour diffusion (21,363 of 99,772 GLB vertices).
