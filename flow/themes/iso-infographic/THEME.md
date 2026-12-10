# iso-infographic

An isometric diorama on a pale paper ground: flat three-tone blocks with no outlines, 2 px ink only for infographic furniture (pins, routes, rings, cut lines), one hue per role. Full style rules: [STYLE.md](STYLE.md). Copy `starter/` and change the scene; keep the draw order `ground` → queue solids → `iso.flush()` → screen-space furniture.

World axes: x runs down-right, y down-left, z up. Things with a larger `x + y + z` are drawn later. A box shows its top, its +y face (left, mid tone) and its +x face (right, dark tone), so put openings and decals on those.

## Engine exports (`/themes/iso-infographic/engine.js`)

| Export | Use |
|---|---|
| `new Iso(g)` | One per frame. Set `iso.cam = {x, y, z, k}` (world point at screen centre, px per unit), queue shapes, call `iso.flush()` once. |
| `iso.P(x,y,z)` / `iso.unP(sx,sy,z)` | World to screen and back, for anchoring screen-space drawing. |
| `iso.push(ox,oy,oz,rot,s)` / `iso.pop()` | Local frame for a moving or turning part; shading follows the rotation. |
| `iso.box(x,y,z,w,d,h,tri,{decal,bias,faceColor,skip})` | Axis box. `decal(I)` paints windows or slots on its faces with `I.face3`. |
| `iso.prism(pts,z,h,tri)` | Extrude any footprint polygon. |
| `iso.cyl(x,y,z,r,h,tri,{axis,n,spin,stripe})` | Standing or lying cylinder; `spin` + `stripe` show rotation. |
| `iso.cone`, `iso.roof`, `iso.sphere` | Cone or pyramid, gable roof, flat-shaded ball (lamps). |
| `iso.flat(pts,z,color)` | Ground decal under all solids. |
| `iso.line3(pts,color,px,{dash})` | 3D polyline in screen-width pixels. |
| `iso.bill(x,y,z,fn)` | 2D drawing anchored in the world and scaled by zoom (people). |
| `iso.text3(str,x,y,z,{plane,size,extrude,tri})` | Isometric type lying or standing on a world plane, optionally extruded. Not timed by the check: also `read(...)` it if it must be read. |
| `iso.face3(pts3,tri,{color,out})` | One shaded polygon, drawn at once; use inside `decal`. |
| `iso.sub(fn)` | Own sorted sub-queue for an interior between back and front walls. |
| `iso.desat`, `iso.keep` | Focus + context: `desat` (0..1) greys the whole frame at flush, shapes queued while `keep = true` stay coloured. |
| `tri(hex)` / `PAL` | Three face tones from one colour; the stock palette (`red green blue cream soil stone mustard`, `ink bg paper`). |
| `FONT` | Font stack for every label (`"Noto Sans KR"`, falls back to Malgun Gothic). |
| `camMix(a,b,f)` | Camera between two poses with log-interpolated zoom. |
| `ground(g,iso,{z,step})` | Paper fill and the faint isometric dot lattice. Call first. |
| `board(iso,x,y,w,d,{top,layers})` | The floating slab: soft shadow, strata on its two front faces, top colour. |
| `plate(iso,x,y,w,d)` | Pale station plate with a dashed ink outline. |
| `route(iso,pts,a,b,{t})` | Dashed ink route on the ground from fraction `a` to `b`; `t` marches the dashes. |
| `routeAt(pts,f)` | `{x,y,z,rot}` at fraction `f` of a polyline, for the piece that travels the route. |
| `pin(iso,x,y,z,{id,read,title,num,unit,dir,up,len,ts,ns,a,icons})` | Label pin: dot, leader, rule, title, number, unit. `a` 0..1 reveals it; with `id` and `read` its text is timed once fully shown. |
| `haloText(g,s,x,y,{font,align,track,halo,read,id})` | Text with a paper halo; pass `read` and `id` to time it. |
| `ring(g,x,y,r,a,t,tag)` | Turning dashed "you are here" ring around the tracked piece. |
| `inset(iso,ax,ay,cx,cy,r,a,drawIn)` | Circular close-up with a leader from an anchor. |
| `cutLine(g,pts,a)` / `hatch(g,pts)` | Dashed cut line drawn to fraction `a`; hatched section face for a cutaway. |
| `card(g,x,y,w,h)` | Pale legend card with an ink border. |
| `caption(g,text,a,{read,id})` | Bottom-centre map-label caption with a cube chip; text wipes in with `a`. |
| `cube(g,x,y,s,tri)` | Small three-tone cube as a legend chip. |
| `ICON.sun/moon/box`, `iconGrid(g,x,y,n,m,cols,gap,draw)` | Isotype icons and a grid with `m` of `n` lit (fractional `m` pops the next one). |
| `person(g,{body,hat,hair,apron,arm,h})` | Minimal figure for `iso.bill`. |
| `shape(iso,pts2d,[x,y,z],{color,depth,plane})`, `sparkPath`, `cursorPath` | Any 2D outline as a shaded isometric solid. |
| `cloud(g,x,y,r)` | Flat two-tone cloud in screen space. |
| `clamp lerp seg ss eo eio back hash TAU C30 S30 rgb css mix hex normal` | Maths and colour helpers. |

## Moves

Names for the brief's `move` (the style's own, `STYLE.md` §8; its camera table is §6).

| Move | The picture | It says |
|---|---|---|
| `cutaway` | A cut line, the near skin slides away, hatched rims remain. | What is inside. |
| `isotype count` | Identical icons pop in, one per beat, into a shape that is the number. | A quantity made countable. |
| `focus and context` | Everything greys except one subject. | This one among all. |
| `inset` | A leader grows into a circular close-up. | A detail without leaving the whole. |
| `scale reveal` | The camera pulls back until the last frame is the finished infographic. | The system at once. |
| `tracked subject` | One piece in the reserved hue rides a route with a ring around it. | A real route; at most two flows on a page. |
| `strata` | The board's edge shows layers being added or removed. | Depth, history, a stack. |

## How the moves are done

- A dashed route drawn slightly ahead of the piece that follows it; the piece turns with the route.
- A tracked piece in the one reserved hue with a ring around it; it changes form inside a station (sheet in, bound report out).
- Label pins revealed just before the piece arrives: dot, leader up, rule, title, large number, half-size unit.
- A station that performs: body wobble, spinning striped drum, lamp and progress bar changing colour, bars growing with a back-ease, squash on landing.
- A legend card whose chips light as each step completes; the last frame is the finished infographic.
- Slow log-zoom push on a board that stays whole in frame; cutaway, circular inset, Isotype count and focus + context when the story needs them.

## What breaks the style

- Outlines on solids, gradients, glow, drop shadows on objects, perspective or any rotated projection.
- Fading a solid in or out: solids arrive by motion or growth; alpha is for ink furniture only.
- One hue used for two roles, or the tracked piece's hue used anywhere else.
- Labels without a halo, labels covering the subject, ink lines thicker than about 3 px, text smaller than about 26 px.
- Long thin parts left to the automatic depth sort: give walls and bases under other parts a negative `bias`.
- An entrance on a hidden face (−x or −y): the piece disappears behind the block instead of going in.
- A board cut by the frame edge, a dark ground, or screen-space UI panels other than the legend card and caption.
