# Nogorpoti assets and credits

All game artwork is bundled locally. The base repository's asset inventory records the origin of the supplied media. No screenshot or protected artwork was added in this upgrade.

## Original assets

Seven original images generated with OpenAI Imagegen for this project supply the raster artwork. The source sheets remain in the ignored local `.private/` directory. The optional `node tools/art.js` command slices the sheets, removes boundary white and encodes WebP files using Sharp. The standard build only needs the final files in `assets/`. These illustrations are stylized. Separate original procedural 3D meshes in viewer.js render on demand using a software depth buffer. The board uses flat illustrations. README screenshots show the project's own rendered interface.

| Files under assets | Contents |
| --- | --- |
| menu.webp | Illustrated Dhaka riverfront, palace and decorated cycle rickshaw |
| title.webp | Legacy lettering retained in source only. Current logo is inline SVG in client.js |
| river.webp | Board interior with a village, water, train, boats and shops |
| l0–l23.webp | 24 separate location illustrations, in the order below |
| p0–p11.webp | Rickshaw, CNG, boat, hilsa, tiger, doyel, tea, pitcher, bus, train, kite, jackfruit |
| p12–p23.webp and e0–e3.webp | 16 special tiles, including three wheels and three surprises |
| p24–p35.webp and s6–s11.webp | 18 food illustrations, mapped by foodArt in data.js |
| s0–s5.webp | Five shop, restaurant and resort stages and a house |
| Corresponding -mini.webp variants | 76 compressed board and menu thumbnails |
| river.mp3 | Original 32-second instrumental generated through OpenAI Sound for this project, with plucked strings, percussion and flute. The matching WAV and continuation source remain private. |

The game uses CSS transforms for the dice, original Web Audio synthesis for sound cues, and browser audio capture for optional peer voice. Generated assets are subject to the terms of the originating services. No exclusive rights, trademark clearance, or independent commercial licensing assessment is asserted.

## Redistributed packages

- Hind Siliguri by Indian Type Foundry, Baloo Da 2 by the Baloo 2 Project Authors and Lilita One by Juan Montoreano are bundled through Fontsource under SIL OFL 1.1.
- Lucide interface icons use ISC licensing with Feather-derived portions credited under MIT.
- PeerJS and its bundled dependencies have license texts in peerjs-license.txt. The development dependencies run during local checks and builds.
- The build copies license texts to `dist/*-license.txt`. Keep them with the published build. The server uses the separately installed MIT-licensed ws library. Dependency versions and package metadata are in the npm lockfile.

## Destination references

Each entry corresponds to an illustration, a region, a cultural note and a short fact in `data.js`. The detail window links to the source. The references support the cultural material only. Prices, rent, business opportunities and card outcomes are fictional.

1. [Ahsan Manzil](https://beautifulbangladesh.gov.bd/cat/heritage/3)
2. [Lalbagh Fort](https://beautifulbangladesh.gov.bd/index.php/district-destination/dhaka/heritage/4)
3. [Panam City](https://beautifulbangladesh.gov.bd/cat/heritage/113)
4. [Hatirjheel](https://greatruns.com/dhaka-hatirjheel-gulshan-lake-south/)
5. [National Parliament](https://beautifulbangladesh.gov.bd/district-destination/dhaka/landmarks/102)
6. [Purbachal](https://pppo.gov.bd/projects-high-rise-apartment-at-purbachal-new-town.php)
7. [Jaflong](https://visitsylhet.bd/en/places/jaflong)
8. [Ratargul](https://beautifulbangladesh.gov.bd/cat/green-zone/25)
9. [Sreemangal](https://tearesortbd.com/dining/tea-lounge)
10. [Sajek Valley](https://beautifulbangladesh.gov.bd/cat/hill-tracts-waterfalls/11)
11. [Nilgiri](https://www.beautifulbangladesh.gov.bd/newsletter/single/279)
12. [Kaptai Lake](https://en.banglapedia.org/index.php/Karnafuli_Hydropower_Station)
13. [Cox’s Bazar](https://en.wikipedia.org/wiki/Cox%27s_Bazar_Beach)
14. [Inani Beach](https://www.beautifulbangladesh.gov.bd/district-destination/coxsbazar/sea-beaches/13)
15. [Saint Martin](https://beautifulbangladesh.gov.bd/cat/island/18)
16. [Kuakata](https://beautifulbangladesh.gov.bd/cat/spring/20)
17. [Sundarbans](https://www.unesco.org/en/articles/sundarbans?hub=66976)
18. [Bhimruli floating market](https://www.dhakatribune.com/feature/219830/floating-guava-market-of-jhalakathi)
19. [Mahasthangarh](https://beautifulbangladesh.gov.bd/district-destination/bogura/landmarks/1)
20. [Paharpur](https://whc.unesco.org/en/list/322)
21. [Sixty Dome Mosque](https://www.beautifulbangladesh.gov.bd/cat/heritage/56)
22. [Padma Bridge](https://www.smec.com/bd/project/padma-multipurpose-bridge/)
23. [National Martyrs’ Memorial](https://en.banglapedia.org/index.php?title=National_Martyrs%E2%80%99_Memorial)
24. [Jamuna Bridge](https://bba.gov.bd/sites/default/files/files/bba.portal.gov.bd/download/ced714cb_7810_40b3_994d_a87cd1cf21e6/2024-10-24-09-32-bdb97cd289b8b05c09ed9f3ef89484e1.pdf#page=22)
