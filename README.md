# Times Tables (prototype)

A smartphone-friendly practice app for multiplication tables that teaches the *meaning* of multiplication, not rote memorisation. It follows the Papua New Guinea Grade 2 and Grade 3 National Mathematics Textbooks.

かけ算の意味から九九を学ぶ、スマホ向けの練習アプリ（試作）です。パプアニューギニアの2年生・3年生の国定教科書に合わせています。

## Pages

| Page | What it does |
|---|---|
| `what-is/` | Start here: tell equal groups from unequal ones, make equal groups, write "in each group × number of groups". |
| `build-table/` | Build each table (2, 5, 3, 4, 6, 7, 8, 9, 1) by adding one group at a time, then practise in mixed order. |
| `secrets/` | Explore the 9 × 9 table: each table jumps by the same number, swapping the numbers gives the same answer, and the same answer appears in different places. |
| `cards/` | Flash-card games from the Teacher's Manual: which card is bigger, find the card with the same answer, and a 2-player game on one phone. |
| `medal/` | Medal challenge in three steps; each medal opens the next. Bronze: 30 questions, 3 hearts, no clock, easy then harder. Silver: 81 in a row, hard from the start, 8 s per question, 6 s from 25, 4 s from 60, 3 s from 70. Gold: 81 in a row, hardest facts, 5 s, 4 s from 30, 3 s from 60, 2 s from 70. In silver and gold a mistake starts again and the missed fact comes back at question 5. |
| `split-dots/` | Cut a field of rugby balls into two facts you already know (e.g. 7 × 6 = 7 × 5 + 7 × 1). |

## Players and stars

The home page asks who is playing. Each player's stars are kept in the phone's browser storage (`store.js`), so several children can share one phone. Nothing is sent anywhere.

## Games open in order

At first only What is × is open. Build the Table opens when What is × is finished, the Card game when the 2, 5, 3 and 4 tables are built, and Split the Dots, Table secrets and the Medal challenge when all nine tables are built. A teacher can tap the title "Times tables" five times to open the teacher menu: open (or close) all games on this phone, and turn debug mode on or off.

## Ranks

Stars from every game add up to a rank, from Rank 15 (first) to Rank 1 (top), like abacus grades. A child can start with any game. One session reaches the first rank (15) at most; later ranks come slowly. From Rank 14 the stars must come from at least 2 games, from Rank 10 from at least 3, and from Rank 5 every game needs at least 3 stars. When a child moves up, a "rank up" screen shows. The medal challenge is separate: it gives bronze, silver and gold medals.

## First visit to a game

The first time a player opens a game, its animal (Kapul the cuscus, Kumul the bird of paradise, Puk Puk the crocodile, Sikau the tree kangaroo, Muruk the cassowary, Kokomo the hornbill) explains the goal in three steps, then runs with a rugby ball and scores a try. The silver and gold medal challenges have their own short explanation the first time.

## Rugby

Ranks have rugby names: Rookie (15–13), Club player (12–9), Star player (8–5), Kumul (4–2) and Kumul captain (1). In the Card game and the medal challenge (not gold), each right answer scores a "TRY! +4"; the points show in the top bar for that game only.

## Answer keys

Where speed matters (medal challenge, the mix-up round of Build the Table) an answer is checked as soon as enough digits are typed, with no OK button. Where children think and count (What is ×, building a table, Split the Dots, Table secrets) they press OK.

## Debug mode (for teachers testing)

Turn it on from the teacher menu (tap the title five times), or open any page with `?debug=1` at the end of the address (for example `https://suurilabo.github.io/pngkuku/?debug=1`). A small red DEBUG button then shows at the bottom left of every page. It can open all games, show the intros again, fill the stars of a game, set a medal, clear the current player, and in the medal challenge jump to the last 2 questions. "Debug off" (or `?debug=0`) hides it again. Debug mode is saved on that phone only.

## Add to home screen

The home page has an "Add to home screen" button. On Android Chrome it opens the phone's own install prompt; otherwise it shows the steps (iPhone: Share → Add to Home Screen; Android: ⋮ menu → Add to Home screen). The app then opens full screen from its own icon and works offline. The button hides when the app is already opened from the home screen.

## Works offline

`sw.js` saves every page the first time the site is opened over the internet. After that the app opens without internet. On Android you can also use "Add to Home screen" to get an app icon.

## How to run

Open `index.html` in a browser. Each page is a single HTML file with no build step and no server. Fonts load from Google Fonts when online; the pages still work offline with system fonts.

## Publish with GitHub Pages

Settings → Pages → Source: *Deploy from a branch* → Branch: `main`, folder `/ (root)`. The site will be at `https://<your-name>.github.io/<repo-name>/`.
