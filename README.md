# Your custom battleship

Author: 2709

A Mindustry mod (v160+) for building flying ships out of ordinary blocks. A ship is a core or storage hull plus any blocks attached to it. In flight every block keeps working (conveyors, drills, pumps, factories, generators, turrets), turrets fire together, and each block casts a shadow on the ground.

Install: put the mod zip into the game's mods folder, or use Mods > Import. In multiplayer the mod is needed on the server and on every client.

The in-game YCB guide (button in the bottom row of the build menu on a PC, next to the arrow of the button panel on a phone) explains every block, key and mechanic. For how the code works, see ARCHITECTURE.md.

## Concept

- A ship exists only after you make it one in build mode: place a core or storage there (or press Y on one) and attach blocks to it.
- On the ground a ship is made of normal blocks. In flight its blocks leave the map and live in a private tile array of their own, so the whole ship can move and turn freely.
- Blocks that lose their connection to the hull fall as debris. If the hull is destroyed, everything it held falls.

## Controls

- G: toggle build mode. The ship lands on the grid for editing and takes off when you leave.
- Y in build mode: move the block under the cursor between the world layer and the ship layer. Hold Y and drag a square to move many blocks.
- Y outside build mode: enter or leave a ship.
- Shift+Y: land the ship, or take it off.
- R in build mode: turn the green front arrow (Shift+R turns it the other way).
- WASD: fly. Q and E turn the ship by hand.
- Left mouse button: all turrets aim at the cursor and fire.

On a phone the ship follows the centre of the screen, and the button panel on the left has the rest of the buttons.

## Blocks

- Rocket, energy (2x2) and fuel (3x3) boosters give thrust. Ship speed is the total thrust times the thrust of one rocket booster, divided by the number of cells.
- Ship Control (2x2, Logic category) runs modules: mine an ore or liquid, rest at a point or on a landing spot, land to refuel, drill and pump rules, join other ships with magnets, preload items, processor actions, and the center the ship turns around (the mean point of all cells by default). Modules run one after another in a loop.
- Landing Spot (1x1) is a place where ships land.
- Magnet (1x1) and Super Magnet (2x2) pull or push ships and join them face to face. Magnets on the ground can draw a hovering ship in and land it.
- Schematic Builder (16x16) prints a ship from a schematic.

In build mode, ground-bound blocks (drills, pumps, thermal generators) can be placed anywhere.

## Orders and behavior

- RTS command mode: Land, Take off, Mine, move and attack orders work on ships.
- Ships collide with mass and momentum, burn and explode, and land and take off with a shadow and dust.
- A wave's drop zone also tears off blocks of ships that hover over it.
- Every block is available on every planet, including planets of other mods. On a planet other than Serpulo the recipe is made of the planet's resources that blocks are built from (fuels that no block needs are skipped).

## Ship interaction checklist (v8.2)

How vanilla mechanics behave on a flying ship. Checked in a real headless server unless noted.

- Mender and overdrive projectors: work (the overdrive gives its full boost to ship blocks).
- Force projector: works; enemy bullets are absorbed by the shield.
- Battery diode: works.
- Erekir heat: heat sources feed heat consumers on the ship, also through heat routers.
- Anti-air and anti-ground turrets: work. Ship turrets shoot ground and air enemies, enemy bullets hit ship blocks. A flying ship is an air target, so air-only shots (flak) hit it and ground-only shots (artillery, flames) pass under it. Fixed in 8.2.
- Leaking conduits: a conduit that ends in empty space leaks onto the ground below the ship. Fixed in 8.2 (the puddle used to appear at the wrong place).
- Special walls: phase walls deflect bullets; surge wall lightning and shielded walls work (see the unique-block checklist below). A plastanium wall absorbs laser beams (checked in 8.4.3).
- Parallax: the ship's own Parallax works. An enemy Parallax damages the nearest block of the ship but does not pull it (limit; 8.4.3).
- Lasers: instant lasers (Lancer type) and continuous beams (Meltdown type) damage the ship blocks along the beam; the first plastanium wall stops it. Ground-only lasers (Lancer) pass under the ship, like other ground-only shots (8.4.3).
- Navanax and Aegires: their lightning and energy fields do not hurt ship blocks (limit).
- Healing bullets of friendly turrets and units mend damaged ship blocks (8.4.3).
- Repair units (Mega and so on) no longer chase destroyed ship blocks (8.4.3).
- Terrain blocks (pumps, drills, thermal generators) placed by dragging a line with the mouse in build mode (8.4.3).
- Floor efficiency: buildings that depend on the floor (thermal generator, and so on) read the real floor under the ship.
- Logic blocks: processors run and sense real world coordinates; their @thisx and @thisy and their links to cells, displays and switches follow the ship (8.4.7).
- Enemy targeting: enemies aim at the body unit in the centre of the ship, not at single blocks (limit).

## Unique block checklist (v8.3)

Blocks that behave differently from ordinary ones, checked on the ground and on a flying ship in a real headless server (v160.7). "Fixed" means a bug found by this checklist.

| Block | On a flying ship |
|---|---|
| Overdrive dome | works |
| Bridge conveyor, phase conveyor | work (7 tiles for the phase one) |
| Power node, surge tower, beam node | work, links survive takeoff |
| Mass driver | works. Fixed in 8.3: it used to aim with pocket coordinates and shoot into the sky. Since 8.4.7 a driver of a flying ship also shoots to a driver on the ground within its range, and keeps the link through take-off, landing and the build mode |
| Regeneration projector | works. Fixed in 8.3: it found no blocks to heal |
| Heat source, heat router | work, also through routers |
| Segment (point defense) | shoots down enemy bullets |
| Shockwave tower | destroys enemy bullets only (by design; it never hurt units) |
| Lancer, arc, ripple, fuse, wave | all fire and hurt enemies |
| Door, blast door | open and close; the blast door opens for friendly units |
| Surge wall, shielded wall | surge wall throws lightning; shielded wall reflects bullets |
| Repair point, unit repair tower | heal friendly units next to the ship |
| Floor-attribute blocks (turbine, vent, crucible, cultivator, extractor, pumps) | read the real floor under the ship and change it while it moves |
| Thorium reactor | explodes and destroys the blocks around it |
| Payload source, unit factories and other payload blocks | units come out into the world. Fixed in 8.3: they used to stay inside. A block payload stays inside, as on land |
| Build tower | rebuilds destroyed blocks of the real map. Fixed in 8.3: it did nothing |
| Plasma bore, cliff crusher | work on the ground; in flight they do not mine (limit) |

## Changelog

8.4.8
- Centre of the ship: without a Center module a flying ship now turns around the mean point of all its cells (before, around its core or storage). The point is found at take-off and moved again each time a block is lost or added; the blocks stay where they are in the world and only the point moves, so the ship does not jump. The Center module still picks another point (core or storage, a chosen block, the mean of cells), and saved ships get the new centre when they are loaded.
- Enemy aim: enemies aim at the centre unit of a ship, and it stayed over the old place and kept its old size when blocks around it were gone, so turrets fired at a zone with nothing in it. Now the centre unit sits in the middle of the blocks that are left and its size is taken from them after every lost block (the same tick).
- Dead blocks as targets: when a block of a ship is destroyed, torn off or lands as debris, every unit that still aimed at it (and every machine that kept it as a target) drops that aim at once.

8.4.7
- Core zone: a core of a ship that was killed (by fire, an explosion or any hit that did not go through the ship's own damage) stayed in the list of the cores of its team, so the build-protection zone of the dead core stayed on the map where the ship had been hit. Such a core is now dropped from the list when its block is lost, and a safety check drops every registered core that is not valid, twice a second. A living core still takes its zone along with a flying ship.
- Processors: @thisx and @thisy kept the numbers of the place where the program was built, so a ship that had moved gave the wrong own coordinates. They now follow the processor every tick of the flight. The links of a processor to its cells, displays and switches were also left at the old map positions: in flight they became invalid, and after landing in another place they stayed broken, so the processor did nothing with them. The links are now moved with the blocks at take-off, landing, the build mode and the joining of ships.
- Mass driver: a driver of a flying ship could not see a driver on the ground (it looked the link up in the pocket of the ship), so it stood idle in flight. It now shoots to the linked driver on the ground while it is in range. The link itself was kept all along (take-off, landing, the build mode); two drivers of the same ship also worked and still do.
- Guide button on a phone: a phone draws the sprites of a mod without smoothing, and the 64-pixel icon came out with strokes of uneven width that changed with the screen density and after a turn of the phone. The icon now has its own smooth texture.

8.4.6
- Pause: the keys G (build mode), Y (move a block between layers, hold and drag a square), R and Shift+R (turn the front arrow), Shift+Y and the layer drag did nothing while the game was paused, so a ship could not be planned on pause. Now the editing works on pause on a PC and on a phone (the move mode too); only the simulation stays stopped. In multiplayer the pause belongs to the server, and the keys of a client still wait for it.
- Schematic Builder: it took any schematic from the library, including one saved in the sandbox with blocks that are not researched in the campaign (or banned by the rules, or from another planet), so the builder printed blocks the player did not have. Now such a schematic is not a ship: the list shows it at the bottom with the names of the blocks, and a schematic sent straight to the server is refused with a message. The check runs again when the printing ends, because the rules can change meanwhile: the builder then clears the schematic and prints nothing. In the sandbox every block stays available.
- The guide (Schematic Builder) describes it in all six languages.

8.4.5
- Magnets: two ships joined by magnets stayed joined after the build mode (G) even when the magnets had no power. Landing forgets the bonds, and the landed ship is one piece of ordinary blocks, so after the next take-off nothing held or released the parts. Now, when a ship takes off, the parts that touch each other only through pairs of magnets that sit front to back (the pairs that join ships in flight) are tied by those magnets again. Charged magnets hold them; magnets without power let go after 1/3 of a second and the parts separate into ships of their own, even if the ship was built as one piece. A pair that has other contact between the parts is not affected, and neither are magnets that face each other (they only push). Checked on a server: charged magnets keep one ship, uncharged ones give two ships, like poles stay one ship, and joining in flight works as before.
- The guide (Magnet) describes it in all six languages.

8.4.4
- Shift+Y (land or take off the ship) did not work on a PC: Shift turns on the game's command mode by itself, and the mod's keys waited while that mode was on, so Y after Shift was ignored and the ship did not land or take off. Shift+Y and Shift+R (turn the front arrow back in the build mode) now work, and the command mode that the Shift switched on is switched off again after the combination. Checked in a real client with real key presses: Shift+Y landed the ship, the second Shift+Y lifted it, Shift+R turned the arrow back. Plain G, Y and R behave as before, and while you are really in the command mode (turned on earlier) they still wait.

8.4.3
- Found by checking the requests of players on the Discord forum.
- Pumps, drills and other terrain blocks placed by dragging a line with the mouse in build mode: only the first block of the line was placed, because the game drops the plans that are valid only for the editor. The whole line is placed now (checked in a real client: 1 pump became 5). Single clicks and the phone were not affected.
- Lasers now hurt flying ships: instant lasers and continuous beams damage the blocks along the beam, and a plastanium wall stops it. Ground-only lasers (Lancer) still pass under the ship, as other ground-only shots do.
- An enemy Parallax now damages the nearest block of a ship (it still does not pull the ship).
- Healing bullets of friendly turrets and units mend ship blocks.
- Mega and other repair units no longer fly to destroyed ship blocks: a destroyed block left a rebuild plan at the coordinates of the private tile array and a stale entry in the damaged-block list.
- Not changed: lightning and energy fields (Navanax, Aegires). The gun of the BetaMindy payload mod could not be tested here.

8.4.2
- Recipes on planets of other mods: the resources of a recipe are now taken only from items that some block is built from. A review on the mod planet Asthosus showed the Fuel Booster asking for lignite, a power resource that nothing is built from, so the block could not be built. Fuels and other items that no block needs are skipped; Serpulo keeps its classic recipes.

8.4.1
- Phone: the guide button moved into the button panel (next to the fold arrow). The floating button next to the build menu could land on top of the interface after the screen turned; on a PC it stays where it was and is kept inside the screen.

8.4
- The mod id changed from fling-bases to your-custom-battleship. Steam takes the Workshop title from the name field of mod.json, so it used to show "fling-bases"; now it shows "Your custom battleship".
- Saves, schematics and ships made by 8.3 and older open in 8.4 (block names and machine data are converted on load). Remove the old version before installing 8.4; the game treats the two ids as different mods, and a Steam Workshop item is bound to the id, so 8.4 is published as a new item.

8.3
- Found with the unique-block checklist: mass driver aimed with pocket coordinates (now with real ones), regeneration projector found no blocks to heal, payload blocks did not release units in flight, build tower did not rebuild anything in flight. All four work now.
- New German translation (English, Russian, Spanish, Simplified Chinese, French and German are complete).
- The guide lists the new limit (plasma bore and cliff crusher in flight).

8.2
- Super Magnet has new textures for all four directions and the power glow.
- Flying ships are air targets: ground-only artillery and flames no longer damage them.
- Leaking conduits put their puddle on the real ground under the ship.
- New French translation (English, Russian, Spanish, Simplified Chinese and French are complete).
- The guide describes the new rules and the limits above.

## Limits

- Maximum ship size is about 110 tiles across.
- Blocks under construction do not move; finish them before takeoff.
- Ground units cannot path to a core that is in the air.
- Plasma bores and cliff crushers do not mine walls while the ship flies.
- Enemies aim at the centre of a ship; lightning and energy fields (Navanax, Aegires) do not hurt its blocks; an enemy Parallax damages the nearest block but cannot pull it.
- Dragging a line of terrain blocks is fixed for the PC mouse; the phone line mode was not changed.
- Settings (Settings > Your custom battleship): thrust of a rocket booster and turning toward the direction of movement.
- The MB console object (scripts/debug.js) helps with debugging.
