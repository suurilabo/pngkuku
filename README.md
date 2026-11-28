# Times Tables (prototype)

A smartphone-friendly practice app for multiplication tables that teaches the *meaning* of multiplication, not rote memorisation. It follows the Papua New Guinea Grade 2 and Grade 3 National Mathematics Textbooks.

かけ算の意味から九九を学ぶ、スマホ向けの練習アプリ（試作）です。パプアニューギニアの2年生・3年生の国定教科書に合わせています。

## Pages

| Page | What it does |
|---|---|
| `build-table/` | Build each table (2, 5, 3, 4, 6, 7, 8, 9, 1) by adding one group at a time, then practise in mixed order. |
| `split-dots/` | Cut a dot array into two facts you already know (e.g. 7 × 6 = 7 × 5 + 7 × 1). |

## How to run

Open `index.html` in a browser. Each page is a single HTML file with no build step and no server. Fonts load from Google Fonts when online; the pages still work offline with system fonts.

## Publish with GitHub Pages

Settings → Pages → Source: *Deploy from a branch* → Branch: `main`, folder `/ (root)`. The site will be at `https://<your-name>.github.io/<repo-name>/`.
