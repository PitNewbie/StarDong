<div align="center">

<img src="./assets/logo.svg" width="112" alt="donghive-scraper logo" />

<img src="https://capsule-render.vercel.app/api?type=waving&amp;color=0:140e00,50:b45309,100:f59e0b&amp;height=135&amp;section=header&amp;text=donghive-scraper&amp;fontSize=42&amp;fontColor=fef3c7&amp;animation=fadeIn&amp;fontAlignY=38&amp;desc=Node.js%20Donghua%20Scraper%20and%20Base64%20Embed%20Resolver&amp;descSize=15&amp;descAlignY=62&amp;descColor=fbbf24" width="100%" alt="donghive-scraper banner" />

<a href="https://github.com/ImKhinne/donghive-scraper">
  <img src="https://readme-typing-svg.demolab.com?font=JetBrains+Mono&amp;weight=500&amp;size=15&amp;duration=2800&amp;pause=1000&amp;color=f59e0b&amp;center=true&amp;vCenter=true&amp;width=460&amp;lines=Ongoing+%26+Completed+Donghua+Catalog;Fast+Search+%26+Series+Metadata+Parser;Auto+Base64+Mirror+to+Embed+Resolver;Zero+API+Key+%E2%80%A2+Pure+ESM+Node.js" alt="typing" />
</a>

<br/>

![Node.js ESM](https://img.shields.io/badge/Node.js-ESM-b45309?style=for-the-badge&amp;logo=nodedotjs&amp;logoColor=fef3c7)
![Axios + Cheerio](https://img.shields.io/badge/Axios_%2B_Cheerio-parser-f59e0b?style=for-the-badge&amp;logo=npm&amp;logoColor=140e00)
![Base64 Embed Resolver](https://img.shields.io/badge/Base64_Embed-Resolver-fbbf24?style=for-the-badge&amp;logo=protodotio&amp;logoColor=140e00)
![No API Key](https://img.shields.io/badge/No_API_Key-required-b45309?style=for-the-badge&amp;logo=key&amp;logoColor=fef3c7)
![License](https://img.shields.io/badge/License-MIT-f59e0b?style=for-the-badge&amp;logo=opensourceinitiative&amp;logoColor=140e00)

<br/>

<img src="https://skillicons.dev/icons?i=js,nodejs,npm,linux,git,github&amp;theme=dark" alt="tech stack" />

</div>

---

## Overview

`donghive-scraper` is a compact ESM module that pulls donghua data straight from
**donghive.vip** — no API key, no tokens, just clean HTTP and a bit of HTML parsing.
It gives you the catalog, search, series metadata, episode lists, and the actual
playable embed links behind each mirror server.

The site hides its players as base64 blobs inside `<option>` tags, so this module
decodes them for you and hands back a tidy list of `{ host, embed }` servers
(dailymotion, d.tube, odysee, morencius, and whatever else shows up).

> It only reads the public pages. No login, no ads, no tracking, no billing.

---

## Project Structure

```text
donghive-scraper/
├── assets/
│   └── logo.svg       # Custom brand mark (hexagon + play + wave)
├── donghive.js        # Scraper module (ESM exports)
├── test.js            # Quick smoke test for every exported function
├── package.json       # type: module + deps + test script
├── LICENSE            # MIT © ImKhinne
├── .gitignore
└── README.md
```

---

## Quick Start

**Requirements:** Node.js **18+** (uses native `fetch`/ESM, though the module itself runs on axios).

```bash
git clone https://github.com/ImKhinne/donghive-scraper.git
cd donghive-scraper
npm install
node test.js        # runs all six functions against the live site
```

### Usage

```js
import { ongoing, completed, search, detail, episode, stream } from './donghive.js';

// Browsing the catalog
const fresh = await ongoing(1);
const done = await completed(2);

// Searching by title
const found = await search('swallowed star');
console.log(found.results[0].slug);   // "swallowed-star"

// Full series metadata
const info = await detail('swallowed-star');
console.log(info.title, info.status, info.genres);

// Episode list
const eps = await episode('swallowed-star');
console.log(eps.count);               // number of episodes

// Resolve the real embed links for one episode
const links = await stream(eps.episodes[0].url);
links.servers.forEach((s) => console.log(s.host, s.embed));
```

---

## Exported Functions

| Function | Parameters | Description |
|----------|------------|-------------|
| `ongoing(page)` | `page` *(default `1`)* | Returns the ongoing donghua catalog for the given page. Each item has `title`, `slug`, `url`, `poster`, `type`, `status`. |
| `completed(page)` | `page` *(default `1`)* | Same shape as `ongoing`, but for finished series. |
| `search(query)` | `query` *(string, required)* | Searches series by title. Returns matching entries with `title`, `slug`, `url`, `poster`, and `genres`. |
| `detail(id)` | `id` *(slug, required)* | Full series metadata: `title`, `poster`, `rating`, `status`, `type`, `network`, `synopsis`, `genres`. Throws if the series is missing. |
| `episode(id)` | `id` *(slug, required)* | Episode list for a series: `number`, `title`, `url`, `date`, plus a `count`. |
| `stream(episodeUrl)` | `episodeUrl` *(episode URL, required)* | Decodes the base64 mirror options into a `servers[]` array of `{ host, embed }`. |

---

## Sample Response

A trimmed `search('swallowed star')` result:

```json
{
  "query": "swallowed star",
  "count": 14,
  "results": [
    {
      "title": "Swallowed Star",
      "slug": "swallowed-star",
      "url": "https://donghive.vip/swallowed-star/",
      "poster": "https://donghive.vip/wp-content/uploads/2025/02/swallowed-star-s4-169x300.webp",
      "genres": ["Action", "Adventure", "Fantasy"]
    }
  ]
}
```

And a `stream(...)` call for one episode:

```json
{
  "title": "Jade Dynasty Episode 96 Subtitle Indonesia",
  "url": "https://donghive.vip/jade-dynasty-episode-96-subtitle-indonesia/",
  "servers": [
    { "host": "geo.dailymotion.com", "embed": "https://geo.dailymotion.com/player/xtv3w.html?video=k5IbRzldV0CSrzNkl26" },
    { "host": "play.d.tube", "embed": "https://play.d.tube/?v=4c68e05c-2842-4746-9a01-0961f361ec20" },
    { "host": "morencius.com", "embed": "https://morencius.com/embed/bxutq65ebkn3" }
  ]
}
```

---

## Notes

- Mirror links can rotate per episode — always resolve them fresh with `stream()`.
- Some mirrors (odysee) carry signed URLs that expire; grab them close to playback time.
- The site is WordPress-backed, so pagination lives in `?page=` and order in `?order=`.

<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&amp;color=0:140e00,50:b45309,100:f59e0b&amp;height=95&amp;section=footer&amp;animation=fadeIn" width="100%" alt="footer" />

</div>
