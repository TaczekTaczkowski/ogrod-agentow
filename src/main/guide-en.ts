import { MAX_SCALE, PLANET_MAPS } from '../shared/packs.ts'

/** Instrukcja robienia paczek po angielsku. Polska jest w packs.ts. Nazwy plików są w obu językach te same. */
export const guideInEnglish = (shelf: (folder: string) => string): string => `HOW TO MAKE YOUR OWN PACK
=========================

1. Change the PNG images in any program, for example Aseprite.
   Keep the image size and the transparent background.
2. Save and go back to the app window. A pack in use refreshes itself.
3. You can delete any file except pack.json. The app then uses the default graphics.
4. To share it, send this whole folder. Save licenses of other people's fonts and photos
   in files named LICENCJA-<name>.txt.

File and folder names must stay in Polish. <name> is the pear's name used in this folder.

IMAGES
gruszki/<name>/cialo.png          124x116  body with clothes, without hands, shoes and face
gruszki/<name>/but.png            24x24    one shoe, used twice
gruszki/<name>/portret.png        36x36    large portrait in the chat
gruszki/<name>/portret-maly.png   18x18    small portrait on buttons
taczki/<name>.png                 76x92    wheelbarrow with its load, without the wheel
pack.png                          up to 256x256, icon on the pack list
tlo.jpg or tlo.png                garden background, from 640x400 to 4096x4096, at most 12 MB
                                  It isn't in this folder, because code draws the default one.
                                  It fills the whole garden: it holds to the bottom and center,
                                  and may crop the sides or top. It looks best with a meadow at the bottom.

HIGHER RESOLUTION
Every image can be 2, 3 and so on up to ${MAX_SCALE} times bigger, for example cialo.png 496x464.
The app then draws at full screen sharpness, so this works for photos and 3D graphics.

EXTRAS (except the left hand they aren't in this folder, because code draws them by default)
gruszki/<name>/oczy.png               124x116  eyeballs. They lie UNDER the body and follow the cursor,
                                               so leave transparent holes in cialo.png.
gruszki/<name>/cialo-mrugniecie.png   124x116  closed eyes
gruszki/<name>/cialo-krzyk.png        124x116  open mouth: when happy, talking or being carried
gruszki/<name>/reka-lewa.png          124x116  everything behind the body: hand, cape and tool
gruszki/<name>/reka-prawa.png         124x116  hand in front of the body, holds the wheelbarrow
taczki/kolo.png                       24x24    wheel for all wheelbarrows, the app turns it
jesion/drzewo.png                     500x350  the whole tree. The ground is 40 pixels above the bottom edge.
jesion/drzewo-mrugniecie.png, drzewo-krzyk.png, oczy.png    500x350, same as for the pears
jesion/maly.png                       115x125  small tree on the planet, in the office and in the sky
jesion/portret.png, portret-maly.png  36x36 and 18x18
wiewiorka/siad-1.png, siad-2.png, bieg-1.png, bieg-2.png    60x52, facing right

PROPS (the pears' tools, antics and signs above heads)
The halo (aureola) and hoop (obrecz) have two halves: the back is behind the character, the front is in front.
Images named "pelna" and "malowany" appear bit by bit over the plain ones, so draw them in the same place.
The pears eat przysmak-1 to 3 after a successful task. kropla and kaluza are Jesion's drink, and the drop color also tints the splashes.
${shelf('rekwizyty')}

BOŻEK'S OFFICE
sciana and boazeria repeat sideways, so their edges must match.
The sides of rama repeat around the big screen, the corners stay unchanged.
okno.png has a transparent 110x260 hole starting at point 25x20. The view for the right time of day shows behind it.
portret.png has transparent holes for the eyes, and portret-oczy.png moves behind them.
The wall, panelling and floor (sciana, boazeria, podloga) work only together.
${shelf('biuro')}

CHRISTMAS EVE
stol.png is the table with dishes. The candle wicks are at points 51x13 and 95.5x14.7, counted in units of 2.5 pixels.
${shelf('wigilia')}

SPACE AND SKILL GALAXY
planeta.png and planeta-1 to ${PLANET_MAPS} are flat maps, twice as wide as they are high.
The app wraps them around a ball and adds the light itself. The left edge of the map must match the right one.
Draw pierscien.png and galaktyka.png from above, the app tilts and turns them.
${shelf('kosmos')}

GRUSZKO BÓG
The cape, body, head, eyes, beard, hands and halo work only as a complete set.
Leave transparent holes for the eyes in the head. chmury.png repeats sideways.
${shelf('bog')}

WINDOWS, BUBBLES AND TEXT
Frames have 24x24 corners that don't change. The sides and the middle repeat.
Leave the middle almost transparent, because the window color lies under the frame.
ramka: windows and bubbles, przycisk: buttons and signs, pole: the place to type.
${shelf('gui')}
gui/czcionka.ttf and gui/naglowek.ttf   text and heading fonts, also .woff2 or .otf, at most 3 MB.
                                        Check that they have Polish letters.
gui/gui.json   text size, corner rounding and colors, for example:
               { "tekst": 1.1, "naglowki": 1, "zaokraglenie": 6,
                 "kolory": { "tlo": { "#fffaea": "#1c1714" }, "tekst": { "#3a2117": "#d8c8a8" }, "linie": {} } }
               On the left a color from paleta.json, on the right yours.
               You change the background (tlo), text (tekst) and lines (linie) separately.

PACK.JSON
kolor           hand color, and without cialo.png also the whole pear
twarz           false when the face is already drawn on cialo.png
twarzX, twarzY  face offset, from -20 to 20. One step is 2 image pixels.
kolo            false when the wheel is already drawn on the wheelbarrow image

PALETA.JSON
On the left the default color (don't change it), on the right yours.
It changes everything the app draws that isn't in the pack's images.
It doesn't change the pack's PNG images. If you only want to recolor the world,
delete the gruszki and taczki folders. Windows and text have their own colors in gui/gui.json.
`.replace(/\n/g, '\r\n')
