// The facts about me the way a terminal prints them. src/scripts/terminal.js types it when it comes into view.
import { e } from '../html.mjs';

const word = (v) => (typeof v === 'string' ? `<span class="t-text">"${e(v)}"</span>` : `<span class="t-fact">${e(v)}</span>`);

export function terminal(ctx) {
  const t = ctx.t.terminal;
  const lines = t.lines.map(([key, value], i) => {
    const shown = Array.isArray(value) ? `[${value.map(word).join(', ')}]` : word(value);
    return `  <span class="t-key">"${e(key)}"</span>: ${shown}${i < t.lines.length - 1 ? ',' : ''}`;
  });
  const prompt = '<span class="t-who">ridha@portfolio</span>:<span class="t-where">~</span>$ ';
  const all = [`${prompt}<span data-typed>whoami</span>`, '{', ...lines, '}', `${prompt}<span class="t-caret"></span>`];
  return `<figure class="term" data-term aria-label="${e(t.label)}">
        <pre><code>${all.map((l) => `<span class="t-line">${l}</span>`).join('')}</code></pre>
      </figure>`;
}
