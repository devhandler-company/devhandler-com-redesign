# Photo Carousel

One large photo at a time, with the neighbouring photos showing at the edges.

Create a two-column table headed **Photo Carousel**, one row per photo, in the
order they should appear. Put the strongest group shot first.

| Photo Carousel | |
| --- | --- |
| Picture | Short description of the photo |

The description is not shown on the page: it becomes the picture's alt text. Alt
text set on the picture itself wins; with neither, the section heading is used.
Rows without a picture are ignored, a table without pictures renders nothing, and
a single picture renders without controls.

- Photos display at 3:2; other ratios are cropped to fit.
- Visitors move it with swipe or trackpad, the arrow buttons, the dots or ← / → keys
  when a photo is focused. The arrows wrap from the last photo to the first. It
  never moves on its own.
- Clicking a photo (or Enter/Space on it) opens it full size over the page. Arrows,
  ← / → keys and swipe change the photo there; Esc, × or a click outside the photo
  closes it, and the carousel moves to the photo last viewed.
- Use web-sized JPGs (~2400 px long side, < 600 KB).

For a mosaic of all photos at once, use [Gallery](../gallery/README.md).
