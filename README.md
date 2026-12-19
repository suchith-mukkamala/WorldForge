# WorldForge

**An autonomous fantasy-world simulator.** Watch societies emerge from the decisions of their inhabitants, influence them as a god, or descend as your own mortal and explore its settlements and trails on foot.

Worldforge began as Evolution Lab (Lab 04) in [CircuitBuilder](https://github.com/suchith-mukkamala/CircuitBuilder) and became an independent project at the v0.7.1 milestone. It is now developed as a standalone application—not an electronics laboratory.

## What you can do

- **v2.49.0 — A World with a Shape** drops the big rectangle. Every world is now drawn as an irregular, roughly round piece of land and sea, floating on a deep ocean backdrop. The outline is a seeded, wobbly ellipse that always keeps every bit of land with a shelf of shallow water around it, so old saves lose nothing. In Stacked 3D the cliffs and hanging vines follow the jagged rim, and the Underworld gets its own uneven outline that keeps every town, road and shaft. The haze and time of day tint now only color the world itself, never the space around it.
- **v2.48.0 — The Chronicle's Timeline** puts a population graph at the top of the Chronicle, with each chapter as a band and every turn of fate marked where it fell. Hover to see the year, the people living and the chapter; click a band to jump to that chapter. A new button saves the whole Chronicle as a book: a single page you can open in any browser, read or print.
- **v2.47.1 — Steady Close-ups** fixes the map flickering and turning blocky when zoomed in, most visible in Stacked 3D. Each finished terrain render handed back a fresh copy of the land, which made the page think the land had changed and render it again without end. The first copy is now kept, so close-ups stay sharp and the terrain worker rests when nothing changes.
- **v2.47.0 — Legends and Moods** gives every chapter of the Chronicle a **figure of the age**: the person whose deeds stood out most, such as founding a town or a faith, awakening an innate gift or working out something new. Click their name to open their family and life story. The Storyteller now has a **mood** you can change on the Chronicle page. Gentle rarely brings hardship and is quick to help, Balanced behaves as before, and Harsh tests any world that does well, often twice in a row. When a new chapter is written, a banner appears on the map with a link to read it.
- **v2.46.0 — The Storyteller** gives every new world a storyteller that writes its history. Every 25 years it looks over the world and writes a chapter in the new **Chronicle** page (under **Explore**): a title for the age, how the peoples fared, which towns rose and fell, the eldest alive, and a few remembered moments. Like a game master it also watches the tension. A world that has thrived for too long may meet a long winter or a fever, a world in trouble may be granted bountiful years, and now and then there is only a strange omen. Every turn of fate runs through the simulation, so cold tolerance, immunity, healers and full granaries decide who comes through. Older worlds can invite the Storyteller from the Chronicle page, and it can be turned off when creating a world.

- **v2.45.1 — Smoother Years** fixes two annoyances while time passes. The map no longer jumps back to the center when the land changes or a new year starts, so the view stays where you left it. The pauses as seasons and years turn are much shorter: the terrain is redrawn in the background and the page keeps showing the last finished image until the new one is ready, instead of rebuilding the land on the main thread. Older worlds also stop rebuilding their height map every year.

- **v2.45.0 — Peoples** lets a species split into peoples of its own in worlds with **GENES & EVOLUTION**. When a group of towns stays apart long enough for its genes to drift clearly away from the rest, it becomes a new people with a name drawn from what sets it apart, such as the Frost Dwarves of Ironhold. Peoples of the same species can still have children together, though less often. The **Gene Pool** tab shows a family tree of every people, the ones that died out included, and a person's genetic profile names the people they belong to. Worlds made before genetics existed can now **awaken genes** from the **Gene Pool** tab: everyone alive gets genes built from the traits they already have, so nothing changes on the day, and from then on traits are inherited. Up close, Underworld crystals, spires and fungus switch to half-size cubes with chipped corners and faceted shading. The **Places** menu no longer opens under the details panel, and the top bars take less room on phones.

- **v2.44.0 — Light & Shadow** adds a time of day to the Surface atlas. Choose **Morning**, **Noon**, **Evening** or **Night** in **Map options**. Trees, buildings and people cast shadows that follow the sun, morning and evening warm the scene, and at night the land darkens while homes glow. The choice is only visual and is remembered between visits. Up close, buildings switch to half-size cubes with stone courses, planks and shingles, and the Underworld floor gets the same fine texture as the Surface, with glowroot sprouts and crystal grit. The selection pin and gift markers stay small when zoomed in, the details panel no longer covers the Underworld controls, and the Underworld's low-resolution shimmer is hidden in close-up.

- **v2.43.0 — Close-Up Detail** adds finer detail as you zoom into the Surface atlas. Ground cells split into smaller blocks with grass blades, pebbles, wildflowers and embers that suit each biome. Trees switch to cubes half the size, with rounder crowns, small leaf tufts and varied leaf shades. Weather clouds thin out from street zoom and clear up close, the seasonal haze is lighter near the ground, and fish become small swimming shapes instead of flat squares. The map at normal zoom is unchanged.

- **v2.42.0 — Full-Screen Atlas** turns the world atlas into a game view. The map fills the window under a slim control bar with the date, population, towns and playback. Place and person details float over the map and can be tucked away with **Details**. Map options, help and notices float on the map instead of pushing it down. The whole interface now uses two typefaces, DM Sans for reading and Pixelify Sans for headings, with a readable minimum size for small labels.

- **v2.41.0 — Genes & Evolution** gives every person two copies of each gene, one from each parent, so variation survives across generations instead of averaging away. Five new traits join vigor, curiosity, fertility and sociability: cold tolerance, heat tolerance, longevity, immunity and stature. Nine inherited conditions can hide in carriers for generations. Some are harmful (brittle bones, barren line, night blindness, the late-onset shaking sickness), some helpful (keen senses, iron gut, long line), and some mixed (marsh blood protects carriers from plague but harms those with two copies; pale skin suffers in heat). Peoples slowly adapt to the climate where they settle. Open **Explore → Gene Pool** to follow each people's traits through time, and a person's profile to see both copies of every gene. New worlds turn this on by default; older worlds are unchanged.

- **v2.40.2 — Faster Terrain Rendering** reuses terrain already loaded by background workers, draws fewer pixels during close-up refreshes, and speeds up the square terrain and scenery rasterizers.

- **v2.40.1 — Smoother Atlas & Movement** draws detailed characters in the visible close-up and builds the World Tree in a background worker. The camera uses a quick terrain preview during rotation. Overhead camera follow now tracks moving people, and paused rooms and trails rest when their scene is still.

- **v2.40.0 — Cube Characters** builds people from shaded cubes in close-up atlas views, on foot, inside buildings, in caves, and in portraits. Hair, clothing, tools, and physical features change with each person. Deer, antelope, herons, and wild birds share the scale of nearby people.

- **v2.39.0 — Seasonal Fruit & Wildlife** brings mulberries in Bloom, cherries in Highsun, wild apples in Harvest, and baobab pods in Frost. Inspect a fruit tree for its stage, then pick ripe fruit to restore energy while exploring on foot. Antelope, deer, herons, and wild birds roam their habitats in Descend. Open **Places** and choose a wildlife sighting to see the herd up close on the Surface atlas.

- **v2.38.1 — Performance & Fixes** speeds up close-up panning in both realms and reduces simulation work for travel, planning, and lava flows. Manual time advances run in the background and can be cancelled. The settlement controls advance the advertised number of years, and a delayed checkpoint preserves newer browser saves.

- **v2.38.0 — Weather Fronts** moves seeded weather across the Surface as the calendar advances. Fair clouds give way to low fog, bright snow clouds, or dark thunderheads with rain and occasional lightning. The atlas, outdoor Descend, and sailing share the same local conditions. Inspect a Surface tile to read its weather or toggle the effects with **Weather** in **Map options**.

- **v2.37.0 — Fine Detail & Reflections** sharpens the raised Surface and Underworld maps at close range, including in **Stacked 3D**. Oaks have branching crowns, buildings have shaded eaves and more detailed walls, and demons and Ash Borne wear distinct outfits. Cave pools catch colored light, and boats leave broken reflections on the water below their sails.

- **v2.36.0 — Light & Materials** adds terrain-cast shadows, banded cliffs, and moving square wave crests to the Surface. Lava, crystals, and glowroot groves light nearby cave floors and water. Descend shares the atlas terrain textures, adds richer street and character detail, and fades scenery when it hides your explorer.

- **v2.35.0 — Caldera Lakes & Drifting Clouds** adds translucent square clouds to the Surface in both perspectives and in **Stacked 3D**. Find **Caldera Lake** under **Places** in a new volcanic world. When spring runoff opens its rim, a channel reaches the coast and the receding lake exposes terraces you can explore on foot.

- **v2.34.1 — Volcanic Island Variety** gives each seed distinct volcanic coastlines, slopes, summits, and coral lagoons.

- **v2.34.0 — Connected Waters** links a Surface river to a waterfall in the Underworld. The lake rises in Bloom, then Highsun exposes the same shoreline for walking. Where lava dams the feeder and a spillway is available, the river fills a second pool. Follow it from **Surface → Rivers → Cavern feeder**, or look for **Seep Lake** under **Underworld → Places**.

- **v2.33.3 — Surface Framing** fits the Surface atlas and the upper deck of **Stacked 3D** around the terrain and the World Tree. The map opens with a plain background and floating islands hidden. Open one from **Places** to see it.

- **v2.33.2 — Atlas Close-ups** raises the zoom limit to 24× across the Surface, Underworld, and Stacked 3D maps. Jump closer by finding a person or settlement. Larger Surface sprites and Underworld townsfolk appear in street views, while the world overview keeps settlement markers easy to scan.

- **v2.33.1 — Cave Roof Cutaway** opens **Stacked 3D** with both layers in clear view. Turn on **Cave roof** to see stepped rock shelves and small stalactites below the Surface. **Natural openings** and cavern headroom are available in either view.

- **v2.33.0 — Living Depths** shapes the rock under the Surface into seeded vaults, low galleries, and stone columns. Open **Stacked 3D** to see the cave roof, with volcanic fractures, river seeps, and skylights where the terrain lines up. Toggle **Cave roof** for an open view of the floor. Crystal fish follow the shores, glowflies drift through damp groves, and bats travel through the passages. Existing worlds keep their floor plans and gain the new scenery.

- **v2.32.0 — Buried Frontiers** gives newly generated Underworlds their own seeded geography. Explore a winding **Rift Sea**, separate **Twin Basins**, or a **Flooded Archipelago**. Islands, lava channels, and ridges vary within each layout. The atlas and Descend show mineral reefs, brighter shallows, waterfall pools, and shore landings. Existing caves keep their maps and gain the new artwork.

- **v2.31.0 — Cavern Canopy** gives both layers in **Stacked 3D** jagged cliff faces, rocky ledges, and mineral seams. Glowing vines grow in uneven clusters from the Surface rock and end in the open space above the Underworld. Open **Underworld → Places** to zoom to natural landmarks such as the Glowroot Canopy, Prism Gallery, and Mineral Terraces when they occur in your world.

- **v2.30.0 — Living Caverns** adds towering glowroot groves, crystal clusters, basalt spires, and steaming mineral pools to the Underworld. Ashgate, Belowleaf, Lantern Quay, and Glassbank have distinct stonework and lighting. Small bats, spores, lava sparks, and water glints bring movement to the 3D atlas and the view on foot. Existing worlds gain the new scenery.

- **v2.29.0 — Underworld Relief** opens a full-size, orbitable 3D map under **Underworld**. Use **Overhead** for a flat view, or **Places** to zoom to a town or shaft. Lava lights nearby rock, the Buried Sea has shallows, and underground towns have more detailed stonework. Temporary lava crossings update as time passes without redrawing the terrain.

- **v2.28.0 — Stacked World** opens the Surface and the Underworld together in **Stacked 3D**. Orbit both layers with one camera, zoom in on the Underworld’s block-built terrain and towns, or select a crater shaft to see where it connects the two elevations. The layer selector also opens either atlas on its own. To travel between layers as a mortal, descend at a volcano and jump through its dormant crater.

- **v2.27.1 — World Layers** puts **Surface** and **Underworld** in the same world atlas. Both layers cover the same world bounds. Pan and zoom underground, find towns and crater shafts in **Places**, and use **Show in Underworld** or **Show on Surface** to follow a passage between maps. Descended mortals reach the Underworld through a dormant crater and can open the full atlas while exploring below. Underground terrain is brighter and easier to distinguish.

- **v2.27.0 — Volcanoes & Underworld** adds seeded volcanic island chains, from fresh cones and black-sand shores to eroded islands and navigable coral lagoons. Lava moves downhill through small terrain squares, cools as it meets seawater, and can build new land that weathers and grows vegetation. Find a volcano under **Places**, walk to its rim, and **Jump into the crater** when it is dormant. Sail the Buried Sea, visit demon and Ash Borne settlements, and chart passages back to the surface. **Map options → Add volcanoes** brings crater shafts and the Underworld to an existing save. Generate a new world for the island chains.

- **v2.26.0 — Tidal Caves** adds basalt arches, limestone chambers, and reef grottoes to the coast. Spot a cave from your sailboat, land on the nearby beach, and follow the dry ledge in at low tide. Find old moorings, fossil beds, or sheltered lagoons, and look for passages that open onto a second cove. The coastal journal records your finds and **Places → Sea caves** lists charted entrances. Existing worlds gain caves along their shores.

- **v2.25.1 — World Tree refinement** sets the World Tree to three times its original sculpted size and rebuilds it with finer bark, tapered limbs, and layered leaf sprays. Scenery grows clear of the trunk and exposed roots. The raised atlas uses depth to hide trees and buildings behind the World Tree. Existing saves pick up the new art at the same site.

- **v2.25.0 — Colossal World Tree** scales the tree up tenfold. Its long roots rise out of the terrain and dive back beneath it, leaving room around settlements and landmarks. Some new worlds grow the tree offshore with a landing and trail on the coast. Use **Places → World Tree** for the full view and **Inspect the roots** to see the terrain below.

- **v2.24.1 — World Tree scenery** rebuilds the tree with a tapered trunk, irregular voxel foliage, and roots that sit along the slope. The crown takes its shape and color from the neighboring biomes, and the grove gets a dappled shadow. Saved worlds with a World Tree get the new scenery on load.

- **v2.24.0 — World Tree** adds a giant tree to newly generated worlds. Its roots raise ridges around a grove that blends into the local biome. Find it in **Places**, start a mortal on its root trail, or sail to the landing marked on the sea chart and follow the trail inland.

- **v2.23.0 — Floating Islands** adds seeded islands with stepped rock undersides, smaller fragments, and waterfalls that feed pools on the ground. Find them in **Places** and use **Show waterfall basin** to see where the water lands. New worlds include floating islands by default. In an older world, choose **Map options → Add floating islands**.

- **v2.22.0 — Seafaring** adds shipyards to coastal towns and lets you steer a sailboat in Descend. Choose a shipyard as your starting location or visit one on foot. Use the sea chart to find shores, go ashore to explore, and return to your moored boat. The game saves your ship and charted landfalls. The atlas reuses terrain during playback and renders full terrain detail in the background on large worlds. Descend now runs its clock on the simulation worker too.

- **v2.21.0 — Building Plots** gives structures cleared yards edged by low brush. New buildings use dry sites, with docks extending into the water and mills set on stream banks. Follow the paving from doors to nearby streets, with stone steps on slopes and plank walks over wet ground. Select a building to see its plot and look through overlapping foliage in the raised atlas or in Descend. Saved towns pick up the new scenery when opened.

- **v2.20.0 — Grounded Structures** fits foundations to the small terrain squares below each building. Stone and timber supports follow slopes, docks face nearby water, and approaches connect to the same entrances used in Descend. All eleven building types, settlement centers, and landmarks have updated block models. Local stone, timber, roof materials, and floodplain or snowy details vary with the site. Existing worlds gain the new scenery.

- **v2.19.1 — Crisp Edges** draws square terrain and block scenery with hard pixel edges in both atlas views and in Descend. The world preview uses the same crisp scaling.

- **v2.19.0 — Coastal Life** sharpens the 2.5D atlas, block scenery and outdoor Descend view. Look for coral clusters in warm shallows and little fish that wander near shore and occasionally jump. Zoom into a coast or explore it on foot to see the fish. Existing worlds gain the same coastal details.

- **v2.18.0 — Riverlands** sharpens the overhead and raised maps and uses the same eight-by-eight pattern of terrain squares at every zoom. Sand, mud, shallows and gravel follow the coast and the riverbanks. Open **Rivers** to trace a course, then **Descend at headwaters** to walk downstream past falls, wooded valleys and fords. Explore new worlds for glacial lakes, canyons, calderas and barrier islands, and survey uncharted landmarks on foot. River settlements can build watermills and fishing docks, with stilt homes, boardwalks, terraces and markets shaped by their surroundings. Spring floods cover low trails, summer exposes gravel bars, and larches turn gold in autumn. Existing saved maps gain the sharper rendering. Generate a new Riverlands world for the new landforms and landmarks.

- **v2.17.0 — Biome Atlas** uses one four-by-four terrain grid across the entire map in both atlas views. Zoom and pan anywhere to inspect the same size of ground squares. New worlds add taiga spruce and larch, wetland willows, and savanna acacias and baobabs. Explore standing stones and a weathered watchtower in **Places**. Settlements farming in the new biomes can build raised granaries to store more food.

- **v2.16.0 — Block Landscapes** adds sharper mountain ridges, river valleys and stepped highlands. Choose **Varied highlands**, **Alpine ranges** or **Rolling hills** under **New World → Relief**. Trees, roofs, walls, fields, rocks and landmarks are built from little cubes in both atlas views and outdoor Descend scenes. Orbit the raised atlas to see different faces of the same structures. Existing worlds keep their saved terrain and gain the new scenery.

- **v2.15.0 — Material Terrain** divides terrain into four-by-four groups of small squares with their own elevations and layers of soil, sand or stone. Water runs downhill, pools and erodes sediment. Soft ground affects travel, and damp soil helps crops and woodland. Select a tile to inspect its cells and choose **Zoom to terrain cells** to see the steps around it. New worlds start with terrain cells enabled. Existing saves can enable them under **Map options**.

- **v2.14.1 — Finer Pixel Tiles** uses smaller square textures in the overhead atlas and gives the 2.5D map stepped tile tops. Zoom into a settlement to see full-size trees, rocks and building sprites.
- **v2.14.0 — Landscapes and Rivers** adds highland streams that cut valleys and irrigate their banks in new worlds. Nearby settlers favor fertile valleys, shallow crossings and sheltered harbors.
- **v2.13.0 — Living Biomes and Trade** blends woodland and grassland through scattered trees and mixed edges. As years pass, nearby canopy, moisture and elevation can change tree cover and local timber supplies. New worlds use living biomes by default. To enable them in an existing world, open **Map options**. Use **Trade** to follow active caravans and ships in either map view, and select a settlement to see its specialty, food production and shortages.

- **v2.12.0 — Closer Adventures** follows your mortal from a close overhead view outdoors and inside. Walk through a marked doorstep to enter a finished building, or press **E** to interact with what you’re facing. Inside, speak with residents, examine furniture, read shelves, and rest to recover energy while a day passes. Saves restore your position inside the room.
- **v2.11.0 — Field Journal** brings ancient sites into mortal exploration. Follow a landmark trail or mark a ruin you can reach from your current scene. Survey it to document the site and learn any unfamiliar knowledge it holds. The field journal and the atlas **Places** search remember which sites you surveyed.
- **v2.10.0 — Atlas zoom** starts with a settlement overview. Select a town pin or use **Places** to jump to a town or an ancient site. Buildings appear at town scale and residents appear when you zoom closer. Select a building on the map or in the town's building list to see its condition or construction progress. **World** fits the entire map in either perspective.
- **v2.9.0 — Town Errands** gives your mortal local jobs. Read a settlement's notice board to gather food for its pantry or deliver supplies to a town that needs them. Follow map markers to the goods and their destination. Town treasuries pay your reward, which you can spend on meals to recover energy. Your current errand, cargo, and recent jobs are saved with the world.
- **v2.8.0 — New Shores** adds twin continents and archipelagos. Choose the geography in **New World**, preview the map, and randomize the seed to see another layout. **Varied worlds** picks a multi-landmass layout from the seed, and **Classic island** uses the earlier generator. New maps have their own bays, inland lakes, mountain ridges, and starting habitats. In Descend, follow trails to coastal landings and sail to reachable settlements on other shores. Existing worlds keep their saved terrain and replay rules.

- **v2.7.0 — Towns and Trails:** Select **Descend** to explore settlements from a close-up pixel-art view. Use **WASD**, the arrow keys, or the touch pad to walk. Press **E** at a signpost to take a trail or enter the next town, at a doorway to enter a completed building, or near a resident to talk. Towns use their actual streets, buildings, terrain, and inhabitants. Watch for wooden bridges and follow the trail signs between connected places. **P** pauses time and **Ascend** returns you to the atlas. Older worlds with a mortal resume at that character's location. Fresh worlds can run six simulated years before your arrival so settlements have time to grow. Atlas camera, layers, and world tools are available under **Map options**.

- **v2.6.2 — Life Inside Homes:** Approach an actual resident inside their household's room and press **E**, or select their name when nearby, to start a conversation. Greet, ask about their life, or offer help; the same real social simulation as outdoors controls responses, fatigue, daily conversation limits, energy exchanges, acquaintance histories and memories. Real household members receive small, bounded relationship benefits from accepted family conversations. Inhabitants stay in stable indoor positions while you walk, and people physically block their occupied floor space instead of shifting seats or overlapping the player. **Esc** closes a conversation before leaving. Existing shared interiors, 2.5D graphics, saved worlds and ongoing autonomous simulation remain unchanged.
- **v2.6.1 — Living Households:** Homes and shelters show real family members who are physically near their own completed residence. Each resident keeps their existing identity and appearance, appears only once, and displays an activity such as resting, caring for family or learning; relatives away from home are listed separately. The room updates with the real world, while its occupants remain autonomous. Weekly time now includes bounded household rest and childcare benefits, plus affordable shared meals that consume actual settlement food and improve wellbeing. No new NPCs, hard population limits, interior-specific saves, or second 3D renderer are required. Ordinary building types still share their category's reusable layout.
- **v2.6.0 — Enterable Buildings:** Every completed structure of a given type now uses a consistent pixel-sharp interior template: residences, shelters, workshops, market stalls, storage, farms, docks, wells and communal halls each have their own reusable furniture and floor plan. Descend as a mortal, approach a building entrance, inspect it and choose **ENTER BUILDING** (or press E twice). Walk inside with **WASD**, navigate around furniture, and return outdoors via E at the door, Esc or Exit Building. The same real building and current resident household are shown inside; the world keeps simulating outside without creating duplicate NPCs, changing saves or loading a separate WebGL engine. These simple templates can be diversified later.
- **v2.5.3 — Movement & World Interaction:** During mortal exploration, constructed houses, workshops, stores and public halls are now physical obstacles instead of walk-through scenery. A held direction gently tries a nearby forward step around crowded spots or building corners, while water, impassable structures, and the authoritative grid remain respected. Approach a real building's road-facing doorway and press **E** (or use its contextual HUD button) to inspect its settlement, condition, architecture and actual resident household. Nearby people remain available for conversation. This establishes stable entrances and interaction controls for future enterable interiors without introducing a separate 3D world, fake inhabitants, new save fields, or changes to autonomous simulation.
- **v2.5.2 — Pokémon-inspired Adventure Camera:** Descending as a mortal now opens a close, low-angle third-person 2.5D perspective. The camera follows the same living person but frames them below center to show more of the road ahead; nearby tree canopies participate in depth sorting so people can walk behind foliage. The world simulation, grid occupancy, saved position, tiny character footprint, and God Mode are unchanged. Use **WASD** to walk, **right-drag** to orbit, **pinch** to zoom, and **V** (or the compact HUD button) to switch to the original raised Atlas camera; ascending restores your previous divine view. The close camera uses a bounded scenic draw distance for foliage and cached terrain to keep motion practical.
- **v2.5.1 — Mortal Movement & Interaction:** Create a character under **◇ Descend**, then walk with **WASD**, speak with nearby people using **E** (or click someone close), and pause/resume lived time with **P**. Movement follows the orbitable 2.5D camera or the overhead map axes, respects land, bridges, actual occupancy and terrain effort, and never enlarges the tiny world sprites. Greet, ask about daily life or offer real energy to a neighbor: encounters, familiarity and support memories persist in both persons' simulation records. NPCs can refuse, and same-day interactions cannot be spammed for effortless reputation. The living world advances one day every two seconds while descended; annual aging, society and dangers still apply. Ascending returns the person to autonomous life. Saved identities and older worlds remain compatible.
- **v2.5.0 — Divine Descent Foundations:** Make a real resident with a chosen species, name, background, appearance and outfit; the character receives ordinary innate trait ranks, genealogy, cognition and world-save identity. Return to god mode or resume the same mortal life later.
- **v2.4.3 — Plagues, Disease & Public Health:** Three fictional infections (Marsh fever, Red pox and Ash cough) can emerge from overcrowded settlements and spread through a bounded number of nearby physical contacts per infected person. Illness has incubation, symptoms, recovery and temporary immunity, affecting real energy, health, work capacity and mortality. Transmission risk depends on local crowding and sanitation—not a global population limit. Wells and communal buildings, medical knowledge, and funded emergency care can reduce spread and harm; sufficiently threatened towns spend real coins and tools on treatment. Infections and disease deaths are tracked in the existing Population Health diagnostics, with compact local health readouts in settlements and illness labels in the People directory. Outbreaks are recorded in the world chronicle; older saves and historical mortality figures remain readable without inventing past epidemics. Contagion never consumes the shared world RNG, never depends on camera zoom, and uses bounded contact sampling so high populations remain practical.
- **v2.4.2 — Large Population Optimization & Legendary Rarity:** Job allocation now ranks candidates once per profession instead of rescanning every adult for every work slot, and settlements find nearby residents from a temporary spatial index rather than repeatedly searching the entire population. This preserves deterministic decisions, travel and economic activity without an artificial population cap or camera-based simulation shortcuts. People are smaller in both world views and never inflate as the camera approaches; full-size portraits remain available in inspection. New births now have drastically rarer innate potential: F 80%, S 0.055%, SS 0.0025%, and SSS 0.00005% (roughly 1 in two million). Existing saved characters keep their recorded ranks; saved worlds and renderers remain compatible. Plagues and public health are planned as a separate civilization update, not a population limiter in this release.
- **v2.4.1 — Fresh Worlds & Clearer First Steps:** The World Creator now automatically picks a new seed every time it opens, so Generate creates a different island without requiring a separate Random click. Players may reuse or enter a known seed, and Replay still recreates the exact same world. First-time visits without a saved world also start on a fresh seed. The main navigation now emphasizes World, Civilizations and God Mode; advanced pages remain in Explore. A three-step starting guide explains how to observe autonomous people, and map layers, the full person sheet, additional time controls, and file/chronicle tools are tucked away until needed. New World opens with a single quick-start action and optional custom settings. Existing saves and 2.5D rendering are unchanged.
- **v2.4 — Living Settlements & Earthworks:** Settlements now display evolving civic hubs and paved streets as their real building count and population grow. Communal halls, storehouses, residences, docks, shelters and workshops have distinct pixel-art details; far-away crowded districts prioritize landmarks and ongoing construction without removing any simulated buildings. Working builders can gradually move soil from high ground to adjacent low ground near roads or planned projects. The underlying, persistent elevations change, affecting terrain-sensitive travel and farming. Earthworks are limited to at most two settlements every four years to keep simulation updates smooth and record a bounded history in the save. No manual terraforming tools or separate 3D renderer are introduced.
- **v2.3.9 — Drag to Explore:** Hold the left mouse button and drag either world view to pan without accidentally inspecting a tile or person. A stationary click still inspects or uses the selected world tool. Right-drag continues orbiting only the 2.5D view, while trackpad/touch panning and pinch zoom are preserved.
- **v2.3.8 — Consistent Character Scale & Mouse Orbit:** Character sprites retain the same small world-space footprint at every zoom level instead of jumping to oversized figures at close range. Right-click and drag horizontally to orbit the raised map in 15° steps; pinch-to-zoom, two-finger panning, and the camera control buttons still work.
- **v2.3.7 — 2.5D World Refinement:** The separate experimental WebGL 3D mode has been removed. The original raised pixel-art world remains the primary view, with more detailed nearby trees, buildings and identifiable character sprites at close zoom. Reusable scenery, building and character sprite caches reduce repaint work as days and seasons advance. The overhead 2D map remains available; simulation and saves are unchanged.
- Generate deterministic fantasy worlds with humans, elves, dwarves and demons.
- See **Natural Awakenings (v2.1.3)**: an innate gift may awaken at a real annual life milestone, with human, elf, dwarf, demon and mixed-ancestry windows scaled to biological maturity and effective lifespan. Roughly one in five individuals has no scheduled natural awakening, regardless of potential rank. Awakening is recorded in the personal chronology and lineage archive and preserved through resurrection. The People directory can filter dormant and awakened lives, sort by awakening date, and visualize progress through an age window. Portraits gain domain-colored glows, while 2D and raised 2.5D sprites gain tiny pixel motes at close zoom. These visual effects change no terrain, ecology or simulation behavior; trait power bonuses still wait for v2.1.5.
- Meet **48 Innate Gifts (v2.1.2)** across eight families: Body, Senses, Mind, Nature, Craft, Social, Spirit and Survival. Every founder and newborn has exactly one stable gift from birth, preserved in the family archive and through resurrection. The People directory shows each gift and can search by gift name or filter by family. Genetics gently influence possible families without forbidding a gift to any species. Older worlds gain deterministic gifts when loaded. Their names and affinities are visible; natural awakening was added in v2.1.3, while active magical/stat effects are still planned for v2.1.5.
- Discover **Innate Potential Ranks (v2.1.1)** in the People directory, individual inspector and family records. Each birth receives a stable rank from F through SSS, including S+ and SS+, with rare high-ranked potential. Filter the roster by minimum potential rank to discover exceptional people. A separate training grade reports what an individual has actually practiced so far. F-rank ability is not worthless; high potential is not automatic mastery. Existing worlds receive a deterministic compatible fallback without rerolling simulation randomness. Age-based awakening and active effects are upcoming patches.
- Switch instantly between the original **top-down 2D** map and a raised **pixel-art 2.5D** landscape. Hills, cliffs, towns and people share the same heightfield and stay selectable in either view, with no graphics-card-heavy 3D engine.
- Use the **Orbit Camera (v2.07)** in the raised view: turn through all 360° in 15° steps (or use the quick 45° buttons), tilt toward the horizon at 18°, use classic 30° or look down from 55°, and reset instantly. All land tiles, real cliffs, trees, people, structures, rivers, outlines and click-to-inspect geometry rotate as one scene. Height and orbit settings stay purely visual, with no impact on physics or saves.
- See **Relief & Scale (v2.06)** in the raised view: adjust **HEIGHT** between natural, dramatic (default) and monumental elevation exaggeration. Layered rock faces, a visible landmass edge, stronger sunlit slopes, ridge contours and irregular vegetation make peaks and valleys read as *height*, not just differently colored texture. People are now one pixel wide and four pixels tall in the raised landscape; overhead-map figures are also much smaller, dwarfed by trees and growing homes. Relief changes only the picture—not the world, physics, saves, or pathfinding.
- Watch **Human-Scale Worlds (v2.05)**: individual mortals move through continuous sub-tile visual positions instead of a few crowded marker slots; a person has roughly one visual footprint unit, a tree two and a building four. The raised map shows *each real building*, not just a generic settlement icon. As settlements grow, builders can spend real wood, clay, stone and effort to evolve stick huts into timber huts, stone dwellings and developed homes. Older saves continue to load with their buildings and histories intact.
- Experience **Physical Geography (v2.0)**: uphill travel takes more effort and influences route choice, rugged sites discourage building, and elevation, slopes and creeks affect farm yields. Previously saved worlds keep their original rules unless you explicitly enable the new terrain physics in the map panel. Waterway shipping still requires actual water tiles.
- Watch intelligent agents prioritize survival, relationships, careers, travel and settlement development, with distinct personalities and memories.
- Follow childhood experiences, households, ancestry, friendships, apprenticeships and long-running family records.
- Observe villages construct actual buildings, draw on renewable wood and regenerating mineral deposits, and gradually develop infrastructure.
- Follow workers as they choose farming, forestry, mining, construction, crafting and trading. Farm labor generates stored food, workshops turn ore and wood into tools, and supply shortages affect job and building priorities.
- Watch caravans carry goods between land-connected settlements. Goods leave the origin when a merchant departs and reach the destination only when the merchant arrives; inventories, prices and community funds respond to shortages.
- Watch communities invest their own wood, stone, labor and treasury in paved roads or bridges over narrow water channels. Well-maintained road segments let merchants move faster without teleporting their cargo.
- Follow settlements specializing in agriculture, forestry, mining, industry or commerce based on resources, existing buildings and local work. Warehouses expand food storage and marketplaces attract traders.
- Observe trade relations forming through delivered shipments: successful exchanges develop trusted partnerships and favorable prices; failed journeys erode trust and can temporarily interrupt trade.
- See coastal communities build boats from real supplies and sail connected waterways. Captains carry provisions, physically cross water, and deliver goods only after disembarking.
- Follow voluntary worker guilds that elect leaders, train members, maintain treasuries, and advocate for local construction.
- Watch communities negotiate trade accords and mutual-aid pacts from past cooperation and residents' social preferences, or impose embargoes after disputes. Emergency food aid still travels as real shipments.
- Zoom into the pixel-art landscape to see individualized mortal sprites: species silhouettes, apparent age, outfits, work gear and inherited visual accents. The same appearance is shown in the person inspector, family archive, People directory and town close-ups.
- Watch animated walkers face north, south, east or west and alternate their stride between actual changes in position. Choose a person and press **FOLLOW** to track their travels with a camera that moves with them; **TRACKING** turns it off.
- Set the world clock to days, weeks, months, seasons or years. The calendar records real dates; daily planners carry out personal actions and real tile-by-tile movement (v1.7), weekly boundaries renew routines and conversations (v1.6), and unplanned travelers can still follow annual goals on month boundaries. Aging, births, bulk work output and economic accounting remain annual.
- Explore the **Age of Knowledge (v1.3)**: agriculture, herbalism, stonecraft, navigation, irrigation, metallurgy, engineering, medicine and writing are specific discoveries, not a global technology tree. People experiment based on their occupations and surroundings, teach nearby friends and family, and may preserve discoveries in communal written archives. Acquired knowledge is tracked on individual profiles and retained in their life records after death; newborns do not inherit it automatically.
- Discover procedurally placed temples, libraries, crypts, vaults and ancient ruins. Curious people independently weigh risk and potential knowledge, pack provisions, follow a chosen site, survive traps or mortal injuries, and sometimes recover a unique artifact that improves their capabilities. Every voyage and outcome is recorded in the **Expeditions & Knowledge** journal; a surviving traveler brings their ideas back to ordinary teaching and settlement archives. Real fallen settlements become named archaeological sites with their historic culture and any knowledge archived before collapse.
- Identify each site by its distinct pixel-art silhouette, spot equipped explorers and artifact holders, and navigate a streamlined WorldForge with a focused journal and secondary pages organized under **More Pages**.
- Follow **Beliefs & Government (v1.5)**: people may found religions from their own life experiences, teach beliefs through actual contact and shared language, question or leave a tradition, or choose no faith at all. Religions have founders, priorities and varying tolerance; no species is assigned a predetermined faith.
- Watch residents establish assemblies, councils, circles of elders or local chiefdoms based on their values. They elect leaders, disagree, and periodically reform their leadership and policies. Community funds and provisions support mutual aid, public learning, traditions or personal autonomy. Inspect legitimacy, dissent, active faiths, government decisions and historical records in the new **Beliefs & Government** archive or in individual settlement and person views.
- Follow **Living Days & Social Choices (v1.6)**: every week, individuals weigh fatigue, hunger, curiosity, companionship, family duties and their chosen jobs before resting, studying, caring, traveling, crafting, working, foraging or reflecting. Nearby people may actually meet, share lessons, become friends or disagree; willingness and language matter. Inspect each person's current routine, morale, fatigue, social needs and a bounded encounter journal in **People**. Time speed never changes the resulting choices, and weekly shifts do not duplicate annual economic production.
- Explore **Settlement Terrain Relief (v1.9.2)**: the existing settlement close-up now shares the world elevation field, with lightweight lighting for steep slopes, high-altitude snow patches, and per-tile height tooltips. This is a graphical refinement, not a new simulation rule.
- Explore **Rivers & Drainage (v1.9.3)**: the existing heightfield drives deterministic runoff paths, connected catchments, creeks and tributaries that flow toward existing water bodies or the edge of the world. The **Watersheds & rivers** map layer colors drainage basins, highlights potential low-lying ponding and traces waterways; select a tile to inspect its catchment and outlet. Small waterways appear on the biome map and settlement close-ups. The v1.9.3 data was originally visual-only; starting with v2.0 physical terrain, creek-bearing farmland gains an irrigation bonus. Streams never turn tiles into navigable water.
- Explore **Living Terrain Details (v1.9.4)**: hand-pixelled oak groves, highland pines, ferns, wildflowers, reeds, boulders, scree, snow-covered crags, crystals, basalt and shoreline ripples now vary by location, biome and altitude. The overworld and settlement close-ups share deterministic motif choices, with greater sprite detail at neighborhood scale. These are decorative textures, **not** new harvestable deposits, roads, obstacles or ecological rules. Existing worlds and save files remain unchanged.
- Explore **Terrain Polish & Performance (v1.9.5)**: every detailed overworld motif is now painted from a tiny reusable atlas with exactly the same pixels, instead of repeating many drawing calls on every scenery refresh. Zoom steps reuse the existing terrain background until deposits or buildings actually need a different render. Clear, compact legends explain biome textures, food, deposits, elevation contours and drainage; settlement scenery gains subtle grounding shadows. No saved data, terrain physics or autonomous decisions change.
- Explore **Terrain Foundations (v1.9.1)**: every new world stores seeded elevation independently of the simulation RNG. Existing worlds retain save compatibility and acquire deterministic heights. See relief shading, snowcaps, shoreline accents, an elevation-and-contours map layer, and altitude readouts; terrain brush edits refresh geography. The elevation model now also powers v2.0 movement, farming, construction and the new perspective.
- Explore **Stability & Performance (v1.8)**: background Web Worker playback with single-flight ordering and safe synchronous fallback, opt-in performance diagnostics, camera-based crowd rendering, approximate indoor visibility, more efficient scenery caching, checksummed versioned saves, backup recovery and stronger release tests. Simulation continues independently of the camera. See [architecture contracts](docs/ARCHITECTURE.md) and the [release acceptance checklist](docs/RELEASE_CHECKLIST.md).\n- Explore **Mind Engine II & Daily Life (v1.7)**: people may hold multiple future plans with several dependent steps, or prefer having no agenda. Real hunger, exhaustion, lost relationships, changed priorities and blocked routes can interrupt plans without erasing their history. Daily actions practice skills, care for dependents, forage from actual tile supplies and travel through safe adjacent cells. The **Life Viewer** in People reveals emotions, plans, motives, progress, interruptions, alternatives considered and remembered outcomes. Conversations now distinguish comfort, debate, shared ambitions, mentorship and reconciliation, with consequences for trust and familiarity. Animated sprites have four walking poses and situation-aware idle/work/study/conversation poses, and the map can trace traveled footprints and planned routes.
- See much stronger and faster **demons**: their inherited physical strength and speed improve actual resource extraction, construction, artisan production, physical recovery and travel frequency. Mixed-ancestry descendants inherit proportional physical abilities. This is a species trait buff; the v1.3 update does not change biome fertility or regrowth.
- Observe natural crowding in settlements: neighborhoods can host bounded groups of inhabitants while wilderness remains more sparsely occupied. More spacious maps support more settlements without the former fixed 54-town limit. Physical crowding is independent of housing quality and household shelter needs.
- Explore textured forests, mountains, waterways, ore deposits and roads, with distinctive building sprites that reveal construction progress, completed homes, docks and ruins.
- Inspect world history, species populations, settlements and individuals as the simulation advances independently of camera zoom.
- Intervene with blessings, curses, divine whispers, direct changes and other godlike abilities while people retain agency over suggestions.
- Save automatically in the browser, or export and import a world as JSON.

## Run locally

Requires Node.js 22 or newer.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Verify

```bash
npm run build
npm test
npm run test:release-smoke
npm run test:long-simulation
npm run test:population-sweep
npm run test:daily-life-sweep -- 40
# Longer optional demographic survey (12 seeds × 250 years):
npm run test:population-sweep -- 250
npm run test:expedition-benchmark -- 31 240
# Gene pool and climate adaptation for one seed (seed, years, on|off):
npm run test:genetics-sweep -- 31 500 on
npm run test:population-sweep -- 120 --genetics
```

The long-run simulation is intentionally more expensive than unit tests. The simulation has no artificial population ceiling, but your hardware and available world tiles still bound what can run efficiently.

## Design principles

1. **World first.** Creatures and civilizations act even when you are not looking at them. Zoom changes presentation, not simulation results.
2. **Mortal agency.** Every person can weigh needs, experiences and social context. Divine whispers may be resisted; direct interventions change reality.
3. **Emergent construction.** Inhabitants decide which buildings to erect and where. The player influences people and conditions, not every building placement.
4. **Consequences over scripts.** Memories, relationships, resources and environmental conditions shape future events without determining anyone's fate in advance.
5. **More than one perspective.** The atlas is a godlike observer and influencer. Descend inhabits a mortal in the same persistent world; ascending returns that person to autonomous life.

## Project roadmap

- **Current** — v2.49.0 gives every world an irregular, roughly round outline. v2.48.0 adds the Chronicle's timeline and book. v2.47.1 steadies zoomed-in close-ups. v2.47.0 adds figures of the age, Storyteller moods and chapter banners. v2.46.0 adds the Storyteller and its Chronicle. v2.45.1 smooths the passing of years, and v2.45.0 adds peoples that split off as their genes drift apart, on top of light and shadow, a full-screen atlas, close-up detail and diploid genetics. GitHub Pages publishes compiled Vite output under `/WorldForge/`.
- **Play:** observe from the atlas, intervene in God Mode, or Descend as a mortal and walk the same world. Press **P** on the atlas to pause or resume time, and **?** for that hint. Mortal exploration keeps its own keys.
- **Future visual direction** — Keep the pixel-art atlas and Descend view. Later, explore procedurally generated planets, additional realms, and interplanetary travel. Inhabiting an existing resident remains a future option.

## Architecture

- `src/evolution/engine.ts`: deterministic world simulation and yearly progression.
- `src/evolution/mind.ts` and `development.ts`: goals, reasoning and life experiences.
- `src/evolution/mindII.ts` and `LifeViewer.tsx`: inspectable reasons and competing priorities, optional multi-step personal agendas, interrupted plans, emotional needs, physically traversed routes, daily activity and a close-up personal viewer.
- `src/evolution/construction.ts` and `resources.ts`: settlement construction, materials and renewable deposits.
- `src/evolution/economy.ts`: annual job allocation, staffed production, markets, shortages and physical merchant shipments.
- `src/evolution/transport.ts`: settlement-funded roads and bridges, route planning, physical travel advantages and upkeep.
- `src/evolution/shipping.ts`: connected-water shipping routes, embarkation, landings and sailor rescue.
- `src/evolution/institutions.ts`: voluntary guild formation, worker training, treasury decisions and diplomatic accords.
- `src/evolution/culture.ts` and `CultureCodex.tsx`: life-influenced religious foundations, personal faith choices, local transmission, elected governments, civic policies, dissent and cultural chronology.
- `src/evolution/pixelArt.ts` and `PixelPortrait.tsx`: deterministic 16×22 character designs, landscape and structure art, and matching full-size portraits. Zoom never mutates the simulation.
- `src/evolution/motion.ts`: visual-only directional movement, timed interpolation and camera centering. These animations and view positions are not saved into the world or used for agent decisions.
- `src/evolution/calendar.ts` and `dailyLife.ts`: canonical day/week/month/year stepping; daily plan execution, bounded weekly schedules and voluntary contextual conversations, monthly movement for non-planners, annual biology and economic production. Playback increments cross the same ordered boundaries.
- `src/evolution/knowledge.ts` and `KnowledgeCodex.tsx`: seeded sites, inherited ruins, individual knowledge and lineage histories, perilous expeditions, artifacts, expedition logs, interpersonal teaching and written archives. `mind.ts` handles independent expedition choices and preparation.
- `src/evolution/density.ts`: deterministic physical capacity for settlement neighborhoods and resident indexes; population scales with developed habitat instead of requiring every person to have a separate tile.
- `src/evolution/genetics.ts`, `GenePoolView.tsx` and `GeneticProfile.tsx`: diploid genomes, inherited conditions, climate strain, gene pool history and the views that show them.
- `src/evolution/divine.ts`: divine actions and their consequences.
- `src/evolution/storage.ts`: versioned checksummed browser snapshots, recovery and older-world compatibility.
- `src/evolution/topography.ts`: deterministic, validated heightfields stored in new worlds and regenerated lazily for older saves; the same data drives both map views and opt-in terrain physics.
- `src/evolution/terrainPhysics.ts`: versioned terrain rules, elevation-weighted travel costs, farming yields and building-site suitability; older saves start with legacy rules and offer explicit opt-in.
- `src/evolution/DepthCanvas.tsx` and `depthProjection.ts`: selectable 2.5D isometric pixel rendering with true elevation offsets, cliff faces and hidden color-coded tile picking; the underlying world is unchanged.
- `src/evolution/spatialDetails.ts` and `depthSprites.ts`: reproducible fractional visual positions and unequal object footprints shared with 2D/2.5D drawing. `construction.ts` owns four persistent building tiers, real upgrades and their material costs; views cannot create upgrades by themselves.
- `src/evolution/simulation.worker.ts` and `simulationProtocol.ts`: one-flight background calendar ticks with revision guards; the UI can fall back to the exact same engine.
- `src/evolution/divineDescent.ts`, `mortalGameplay.ts` and `MortalHUD.tsx`: one persistent custom mortal, direct world-space movement, limited real social encounters and the minimal player controls; the same calendar and biological simulation continues around the player.
- `src/evolution/populationVisibility.ts`: stable display-only crowd sampling and indoor visibility hints; physical interior simulation is future work.
- `src/evolution/releaseSmoke.ts`: deterministic release gating for world boundaries, camera independence and saved-world integrity.
- `src/evolution/populationSweep.ts`: multi-seed long-horizon demographic diagnostics to detect systematic species collapse.
- `src/evolution/WorldforgeApp.tsx`: god-perspective controls and a focused playable-mortal interface.

The `evolution` folder retains its historical internal name to keep the existing simulation modules and tests recognizable. It can be renamed in a future dedicated refactor.

### v2.1.5 — Active Traits & Scenic Atmosphere

Awakened innate gifts now cause modest, deterministic effects on actual travel,
foraging, recovery, practice, relationships and Mind Engine priorities. Each of
the 48 catalog gifts has an effect specialty, scaled by its persistent
potential rank and relevant trained skills. Dormant gifts have no active
benefits; safety and individual agency still outweigh soft trait priorities.

The overhead and raised 2.5D maps feature enhanced pixel terrain, brighter
roof and vegetation details, layered seasonal lighting, dappled cloud shadows,
and calendar-based particles. Seasonal visuals are decorative: they do not
create simulated weather or modify ecology, RNG state or world saves.

### v2.1.5.2 — World-Scale Performance & Saving

- Yearly settlement censuses, foundation exclusion zones and well recovery
  bonuses use exact indexed Chebyshev neighborhoods instead of repeated
  population-by-settlement / population-by-well scans.
- Mind Engine II's bounded A* now uses a stable indexed priority frontier,
  preserving historical route order including ties while avoiding linear
  scans of its open set.
- Large autosaves encode their world core once instead of JSON serializing
  the same world twice. Unchanged immutable snapshots are not saved again.
- The IndexedDB rolling backup still validates unknown previous saves and
  recovers the latest valid checkpoint, but trusts the exact prior snapshot
  written successfully through the application's canonical encoder.
- Gameplay, AI choices, route results, population limits, graphics, historical
  saves and world RNG behavior are unchanged. New parity tests compare the
  optimizations with the previous pathfinder and spatial scans.

### v2.1.6 — 2.5D World & Clean Game Interface

The raised, orbitable 2.5D world is now the **default**; an explicit overhead
selection persists in browser view preferences independently of the world save.
Finding a person, settlement or ancient site no longer forcibly changes map
perspective, and the 2.5D camera can center a chosen geographic tile.

The main world HUD replaces everyday dropdowns with one-click perspective and
layer buttons, compact playback pace buttons, and a quieter three-stat overview.
Camera controls and optional divine world editing open only when requested;
archive pages live behind a single clear navigation expander. The layout adapts
to smaller screens and maintains accessible button states.

The static 2.5D terrain gains seeded biome color variation, illuminated
shorelines, tiny material details, brighter tree silhouettes, textured building
tiers and **real existing transport/settlement roads**. These are presentation
updates cached with the terrain render; no additional simulation RNG, world
schema changes, performance-heavy NPC drawing or physics changes are required.

#### Trackpad navigation (v2.1.6)
Pinch with two fingers over the map to zoom toward the cursor (Chrome and
Firefox ctrl-wheel gestures; native Safari gesturechange supported). Swipe
with two fingers to pan horizontally or vertically using native scroll inertia.
Manual gestures release the follow camera, and map magnification is limited
to 1×–8×. Zoom buttons and keyboard-accessible map selection remain.
