# Gallery

Photo mosaic for team and culture photos.

Create a one-column table headed **Gallery (mosaic)** with one picture per row.
Give every picture meaningful alt text. Extra cells and text are ignored; a table
without pictures renders nothing.

- Desktop (≥ 900 px): four-column bento grid. The first photo is the large 2×2
  tile, so put the strongest group shot first. With six photos the last three
  become wide frames (good for landscape group shots); five photos fill two rows
  exactly. Other counts flow densely after the lead tile.
- Mobile: horizontal swipe strip with scroll snap, 4:3 frames.

Photos are cropped with `object-fit: cover`, anchored to the top so heads stay in frame.
Clicking (or Enter/Space on) a photo opens it full size in a lightbox: arrows,
← / → keys and swipe move between photos; Esc, × or a backdrop click closes it. Upload web-sized JPGs
(~2400 px long side, < 600 KB) to Drive `images/`, named `team-<n>.jpg`.
