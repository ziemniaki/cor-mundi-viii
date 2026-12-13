# The Last Judgement · Dies Irae VIII · Cor Mundi · The Surveyors

[Enter the work](https://ziemniaki.github.io/cor-mundi-viii/?v=13)

A perpetual oratorio for a single witness. A vein of light passes under the teeth of a brass wheel. Follow it around your head and it passes over them. A second, smaller pulse follows the first. The instrument is alive.

## The Surveyors
Ten crews of twelve traverse an invisible cubic lattice. Their routes change one coordinate at a time. Crews survey the bands, box in a moving target, probe the weave and approach the witness in small inspection parties. Individual workers transfer between crews. At overload the formation breaks apart and two fragmented shock fronts travel out from the joint.

Most work happens on the outer shells. A single crew can send three observers inward while their escorts keep their distance. Close repairs use fewer crews and alternate with distant work.

The hulls have patches of oxidised steel and a scored gold ring around each central optic. Amber indicates survey or escort duty, violet marks a probe, cyan signals an inspection of the witness and red marks repair or rupture. Both eyes see the same meshes from different positions. The renderer culls distant offscreen bodies and draws the visible instances in a single batch per eye. A second pass draws emissive lights, beams, trails and shock fronts. The software fallback uses simpler solid bodies.

For a source at distance d the amplitude multiplier is 1 / sqrt(1 + (d / r)²). The reference distance r is 2.4 metres for motors, 3 for small gestures and 8 for ruptures. The rupture distance sets the level of both the direct sound and the reverberant tail at onset. The independent oratorio continues across changes of work site.

A close inspection sounds a pair of short calls. Each crew has a head-relative motor voice controlled by its nearest member. The fast cuts give way to a swelling chord before a rupture. At entry the instrument generates a stereo recording of a modelled plate with sixteen modes, excited by a field of small fractures. An eight-line feedback network creates a long, frequency-dependent decay. Each rupture layers two tunings of this sound with scattered cuts and a twelve-voice response on the current harmony. The next crew can arrive while the previous chord is still sounding.

## Single view
Choose Full screen on a phone in portrait or landscape. Swipe to turn, or enable motion before entering. Rotate at any time. If the browser keeps its toolbars visible, hide them or launch from the Home Screen for more space. On a computer choose Full screen or Windowed, drag to turn and press F to switch between them.

## Cardboard
Open in Safari over HTTPS. Hide the toolbar or launch from the Home Screen for more display space. Unlock rotation. Use headphones at a comfortable volume. Sit facing forward, turn the phone sideways, tap Cardboard and grant motion access. Place the phone in the viewer during the eight-second lead-in. Face forward until the sound begins. There are no further controls. Switch away to pause or close the tab to end.

The optical profile approximates a compact phone and a generic Cardboard viewer. Individual lenses, screen alignment and sensor drift vary. Orientation tracking drives a virtual neck pivot. There is no tracking of physical translation. On desktop, drag to turn. If motion is unavailable, choose Full screen and swipe.

## Construction
Nine rotating shells carry 21 closed bands. Three generated transparent WebP sheets supply the materials. At startup the renderer unwraps a circular brass seal and two vortices into strips and packs them alongside the writing, pendants and pointed arches. Each strip wraps an integer number of times around a mesh.

The outer latitudes share a spherical surface. Closer in, the strands bend away from the sphere. Latitude and depth oscillate a quarter cycle apart so paired strands exchange places at each crossing. Off-centre rotations and banked edges change the apparent width. The innermost writing expands as its orbit contracts. A shared, slowly varying clock couples the breath, double pulse and approach. Travelling impulses on each shell accelerate independently at random intervals.

WebGL 2 uses one instanced indexed draw per eye for the weave, with premultiplied textures, mipmaps, depth testing and a radial lens pass with adaptive resolution. A lighter Canvas 2D fallback approximates the surfaces with depth-sorted tangent strips.

The audio clock drives the image. Web Audio schedules inharmonic bells, formant spectra, air and high metallic grains in eight head-relative groups. An ascending series of partials circles the listener as the alphabet approaches.

Serve this folder as static files. Desktop development works with python3 -m http.server on localhost. A phone needs HTTPS for motion permission.

Run `node tests/lattice.cjs` to check axis-aligned travel, crew changes and the viewer exclusion zone over a seeded three-minute simulation.
