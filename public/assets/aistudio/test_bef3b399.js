import { ongoing, completed, search, detail, episode, stream } from './donghive.js';

const log = (label, data) => console.log(`\n## ${label}\n` + JSON.stringify(data, null, 2));
const brief = (r) => ({ count: r.results.length, sample: r.results[0] });

const on = await ongoing(1);
log('ongoing', { page: on.page, ...brief(on) });

const comp = await completed(1);
log('completed', { page: comp.page, ...brief(comp) });

const s = await search('swallowed');
log('search', { query: s.query, ...brief(s) });

const slug = on.results[0].slug;
const d = await detail(slug);
log('detail', d);

const e = await episode(slug);
log('episode', { id: e.id, count: e.count, sample: e.episodes[0] });

if (e.episodes[0]) {
  const st = await stream(e.episodes[0].url);
  log('stream', st);
}
