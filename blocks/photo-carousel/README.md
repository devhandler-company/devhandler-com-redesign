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
- Visitors move it with swipe or trackpad, the arrow buttons, the dots, ← / → keys
  when the photos are focused, or a click on a neighbouring photo. The arrows wrap
  from the last photo to the first. It never moves on its own.
- Use web-sized JPGs (~2400 px long side, < 600 KB).

For a mosaic of all photos at once, use [Gallery](../gallery/README.md).
