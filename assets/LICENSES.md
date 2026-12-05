# Licences of the pictures

The pictures here are outside the MIT licence of the code (`LICENSE`) and outside the CC BY-NC licence of the texts and data (`LICENSE-CONTENT.md`), except where the table says so. There are no museum photos and no scans of fossils.

| Folder | What | Licence |
|---|---|---|
| `body/` | Renders of the faceless clay figure (bodies and head studies), and `joints.json` (where organs are in them) | CC0 1.0 |
| `brain/` | Renders of a modern brain, a smoothed brain and region masks | CC BY 4.0 |
| `tools/` | Illustrations of eight tools, modelled from scratch for Tabar | CC BY-NC 4.0, like the content |
| `moments/` | Fourteen moment objects, modelled from scratch and rendered by the author of Tabar | CC BY-NC 4.0, like the content |

## body/

Made with the MakeHuman base mesh, rig and targets, released by the MakeHuman community under CC0 1.0: https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.ASSETS.md (text: https://creativecommons.org/publicdomain/zero/1.0/). Reshaped with the numbers of each species, posed, fused into one smooth skin with the face smoothed away, given a matte clay surface with a faint tint per species, and rendered with Blender. The renders are CC0 too. Proportions are guesses; skin colour, face and hair are left out on purpose.

## brain/

BodyParts3D, © The Database Center for Life Science, licensed under CC BY 4.0: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html (text: https://creativecommons.org/licenses/by/4.0/). Publication: Mitsuhashi et al. (2009), https://doi.org/10.1093/nar/gkn613. The geometry came through an adapted copy of BodyParts3D 4.0 (units and axes changed, meshes simplified, normals quantised).

Changes made for Tabar: only the brain was kept; parts were grouped into regions and welded; new colours, light and camera; a smoothed version without folds was made; region masks were made; everything was rendered with Blender at 12 angles and compressed. On screen it is scaled, stretched and coloured. The licensor does not endorse this use.

## moments/

One object for each of the fourteen moments (footprints, stones, fire, a raft, a pillar and so on), modelled from scratch in Blender in the same clay style and rendered by the author of Tabar (scripts: `body3d/moments.py` in the project archive). Illustrations, not scans or replicas of finds. CC BY-NC 4.0 like the content: https://creativecommons.org/licenses/by-nc/4.0/

## tools/

Eight tools (from the Lomekwi core to the eyed needle), modelled from scratch in Blender in the clay style of the moment objects and rendered by the author of Tabar (script: `body3d/tools_clay.py` in the project archive, which reuses the light and camera of `moments.py`). Illustrations, not scans or replicas of finds. CC BY-NC 4.0 like the content: https://creativecommons.org/licenses/by-nc/4.0/
