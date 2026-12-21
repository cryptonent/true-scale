# Landmark library

Every landmark stands at its true height. Use these ids in a scene's `landmarks`. Heights are the commonly published figures for each; the planes are typical cruising altitudes. The space heights are measured straight up from the ground (Earth's curve is not drawn, and the page says so): the space station orbits about 400 km up (NASA), GPS satellites about 20,200 km (gps.gov), geostationary satellites 35,786 km, and the Moon is 384,400 km away on average (NASA).

| id | Name | Height | Kind | Model |
|---|---|---|---|---|
| `die` | A die | 16 mm | object | built in code |
| `phone` | A phone | 14.7 cm | object | built in code |
| `pin` | A bowling pin | 38 cm (15 in) | object | built in code |
| `cone` | A traffic cone | 71 cm (28 in) | object | built in code |
| `person` | A person | 1.75 m | object | Dennis Posed 004, Renderpeople (CC BY 4.0) |
| `bus` | A double-decker bus | 4.4 m | object | London Bus, Winslow (CC BY) |
| `house` | A two-storey house | 8 m | building | Two-Story Spec House, pwc-phil (CC BY) |
| `pisa` | Leaning Tower of Pisa | 56 m | building | Leaning Tower of Pisa, timrbsnow (CC BY) |
| `bigben` | Big Ben | 96 m | building | Solid Big Ben, MakeALot (CC BY) |
| `pyramid` | Great Pyramid of Giza | 138.5 m | building | built in code |
| `eiffel` | Eiffel Tower | 330 m | building | Eiffel Tower, Blaha_Design (CC BY) |
| `esb` | Empire State Building | 443 m | building | Empire State Building, Blaha_Design (CC BY) |
| `burj` | Burj Khalifa | 828 m | building | Burj Khalifa, Blaha_Design (CC BY) |
| `fuji` | Mount Fuji | 3,776 m | mountain | SRTM terrain, USGS (public domain) |
| `everest` | Mount Everest | 8,849 m | mountain | SRTM terrain, USGS (public domain) |
| `b747` | Boeing 747 cruising | 10.7 km (35,000 ft) | altitude | Boeing 747 8I, Xdhsqj (CC BY) |
| `concorde` | Concorde cruising | up to 18.3 km (60,000 ft) | altitude | Model Concorde, FL_PROFIT (CC BY) |
| `sr71` | SR-71 Blackbird cruising | 25.9 km (85,000 ft) | altitude | Blackbird SR 71, Occupied_Brain (CC BY) |
| `iss` | Space station orbit | about 400 km | space | a light, built in code |
| `gps` | GPS satellites | 20,200 km | space | a light, built in code |
| `geo` | Geostationary satellites | 35,786 km | space | a light, built in code |
| `moon` | The Moon | 384,400 km (average distance) | space | a sphere at its true size, 3,474 km across |

The page credits every model it shows automatically, as their licences require.

## How the library is drawn

- Each model is simplified, painted per part and glazed like a porcelain miniature under one studio light, so the set reads as one family. Ambient occlusion is baked into the vertices.
- Buildings and objects stand on a low display plinth (at most 1% of their height). Mountains are true width and height, pressed to a third front to back so their foothills stay out of the way. Planes fly at their cruising height with a contrail, drawn larger far away so they stay visible.
- Each one has an entrance (the die tumbles, the bus drives in, buildings rise out of their plinths, planes fly in, the space heights pop up) and a small idle motion once it has arrived.
- The page notes all of this in the fine print.

## Picking landmarks

- Keep the full set when the stack's range is wide; the camera only ever shows the last one passed and the next.
- You do not need to drop ones far outside the range: the page only shows, describes and credits the landmarks the stack comes near.
- Bring your own when a familiar object of the right size is missing (a shipping container, a football pitch goal, a local tower). See "Your own objects" in [scene-format.md](scene-format.md).
