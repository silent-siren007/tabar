# Licences of the pictures

The pictures here are outside the MIT licence of the code (`LICENSE`) and outside the CC BY-NC licence of the texts and data (`LICENSE-CONTENT.md`), except where the table says so. There are no museum photos and no scans of fossils.

| Folder | What | Licence |
|---|---|---|
| `body/` | Renders of the faceless clay figure (bodies and head studies), and `joints.json` (where organs are in them) | CC0 1.0 |
| `anatomy/` | The layered body: skin, muscle, bone and eye geometry, rig and `meta.json` (part names and rig joints) | CC BY 4.0 |
| `brain/` | Renders of a modern brain, a smoothed brain and region masks | CC BY 4.0 |
| `tools/` | Illustrations of eight tools, modelled from scratch for Tabar | CC BY-NC 4.0, like the content |
| `moments/` | Fourteen moment objects, modelled from scratch and rendered by the author of Tabar | CC BY-NC 4.0, like the content |
| `moments-line/` | Line pictograms of the fourteen moments, drawn by hand for Tabar | CC BY-NC 4.0 |

## body/

Made with the MakeHuman base mesh, rig and targets, released by the MakeHuman community under CC0 1.0: https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.ASSETS.md (text: https://creativecommons.org/publicdomain/zero/1.0/). Reshaped with the numbers of each species, posed, fused into one smooth skin with the face smoothed away, given a matte clay surface with a faint tint per species, and rendered with Blender. The renders are CC0 too. Proportions are guesses; skin colour, face and hair are left out on purpose.

## brain/

BodyParts3D, © The Database Center for Life Science, licensed under CC BY 4.0: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html (text: https://creativecommons.org/licenses/by/4.0/). Publication: Mitsuhashi et al. (2009), https://doi.org/10.1093/nar/gkn613. The geometry came through an adapted copy of BodyParts3D 4.0 (units and axes changed, meshes simplified, normals quantised).

Changes made for Tabar: only the brain was kept; parts were grouped into regions and welded; new colours, light and camera; a smoothed version without folds was made; region masks were made; everything was rendered with Blender at 12 angles and compressed. On screen it is scaled, stretched and coloured. The licensor does not endorse this use.

## moments/

One object for each of the fourteen moments (footprints, stones, fire, a raft, a pillar and so on), modelled from scratch in Blender in the same clay style and rendered by the author of Tabar (scripts: `body3d/moments.py` in the project archive). Illustrations, not scans or replicas of finds. CC BY-NC 4.0 like the content: https://creativecommons.org/licenses/by-nc/4.0/

## moments-line/

One line pictogram for each of the fourteen moments (v3: they replace the clay renders on the card and in the brain's small pane), drawn by hand in SVG for Tabar. Illustrations, not replicas of finds. CC BY-NC 4.0 like the content: https://creativecommons.org/licenses/by-nc/4.0/

## anatomy/

BodyParts3D, © The Database Center for Life Science, licensed under CC BY 4.0: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html (text: https://creativecommons.org/licenses/by/4.0/). Publication: Mitsuhashi et al. (2009), https://doi.org/10.1093/nar/gkn613. Source geometry: `isa_BP3D_4.0_obj_99.zip`, BodyParts3D 4.0 (adult male reference anatomy).

Changes made for Tabar: only skin, muscle, bone and eyes were kept; units and axes converted; meshes simplified (meshoptimizer, 0.2% error per structure) and welded; normals quantised; the groin of the skin smoothed; a walking rig, skinning weights and ambient occlusion were computed; everything was packed into gzip binary chunks (`*.bin`). On screen it is reshaped with the numbers of each species, posed walking and given new colours, light and surfaces. The licensor does not endorse this use.

Drawn with three.js r128 (MIT licence, © 2010-2021 three.js authors: https://github.com/mrdoob/three.js/blob/r128/LICENSE), loaded on demand from cdnjs with a fixed integrity hash; it is not stored in this repository.

## tools/

Eight tools (from the Lomekwi core to the eyed needle), modelled from scratch in Blender in the clay style of the moment objects and rendered by the author of Tabar (script: `body3d/tools_clay.py` in the project archive, which reuses the light and camera of `moments.py`). Illustrations, not scans or replicas of finds. CC BY-NC 4.0 like the content: https://creativecommons.org/licenses/by-nc/4.0/
