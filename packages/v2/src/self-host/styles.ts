export const styles = `
:root {
  font: 14px/1.45 Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  color-scheme: light dark;
  --bg: #f5f7f9;
  --surface: #fff;
  --ink: #1c2938;
  --muted: #59697c;
  --line: #dbe1e7;
  --accent: #006a58;
  --tint: #def5ed;
  --warn: #ae3039;
  --error: #fff0ef;
  --violet: #5a37bf;
  --pill: #eee9ff;
  --mono: "SFMono-Regular", Consolas, "Liberation Mono", monospace;
  color: var(--ink);
  background: var(--bg);
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #111720; --surface: #19212d; --ink: #edf2f7; --muted: #a0b0c5; --line: #334154;
    --accent: #74dfc6; --tint: #133b36; --warn: #ffabae; --error: #432429;
    --violet: #cfbcff; --pill: #392f57;
  }
}
* { box-sizing: border-box; min-width: 0; }
body, fieldset, h1, h2, h3, p, pre { margin: 0; }
body { overflow-wrap: anywhere; }
#root { height: 100dvh; display: flex; flex-direction: column; }
header {
  background: #142130; color: #f1f7fc; display: flex; align-items: center;
  padding: 14px 24px; gap: 14px; border-bottom: 1px solid var(--line);
}
header svg { flex: none; color: #65e1c1; }
header code { background: #243748; border-radius: 6px; padding: 5px 10px; white-space: nowrap; }
header [role=status] { color: #a6dfd3; margin-left: auto; font-size: 13px; max-width: 45%; }
[role=alert] { display: flex; justify-content: space-between; align-items: center; padding: 8px 20px; }
h1 { font-size: 18px; letter-spacing: -.025em; }
h2 { font-size: 16px; letter-spacing: -.02em; }
h3 { font-size: 11px; text-transform: uppercase; letter-spacing: .09em; color: var(--muted); }
small, p, code { font-size: 12px; color: var(--muted); }
code, pre, .uuid, .source, .pill { font-family: var(--mono); }
header code, .editor code { color: #d4dfeb; }
.studio {
  display: grid; flex: 1; min-height: 0; padding: 0; border: 0;
  grid-template-columns: clamp(245px, 20vw, 340px) minmax(0, 1fr) clamp(315px, 25vw, 420px);
}
nav, main, aside { overflow-y: auto; padding: clamp(16px, 1.6vw, 30px); }
nav, aside { background: var(--surface); }
nav { border-right: 1px solid var(--line); }
aside { border-left: 1px solid var(--line); }
main > div { max-width: 1060px; margin: auto; }
main section, main > div > details {
  padding: 18px; background: var(--surface); border: 1px solid var(--line);
  border-radius: 12px; box-shadow: 0 2px 6px #14213006;
}
.row { display: flex; align-items: center; gap: 8px; }
.wrap { flex-wrap: wrap; }
.end { margin-left: auto; }
.stack, form:not(.row) { display: flex; flex-direction: column; gap: 12px; }
aside section + section, nav section + section { border-top: 1px solid var(--line); padding-top: 18px; }
aside.stack, nav.stack { gap: 18px; }
input, textarea, select, button, summary {
  font: inherit; color: inherit; background: var(--surface); border: 1px solid var(--line);
  padding: 7px 10px; border-radius: 7px; max-width: 100%;
}
.row input:not([type=checkbox]), select { flex: 1 1 0; min-height: 34px; }
nav > input { flex: none; }
.wrap input, .wrap select { min-width: 125px; }
input[type=checkbox] { accent-color: var(--accent); margin: 0 6px; vertical-align: middle; }
label, button, summary, select { font-size: 13px; font-weight: 550; cursor: pointer; }
button:hover:not(:disabled), summary:hover { background: var(--bg); border-color: var(--muted); }
:focus-visible { outline: 2px solid #309cce; outline-offset: 2px; }
button:disabled { opacity: .48; cursor: default; }
summary { color: var(--accent); border: 0; padding: 0; }
details[open] > * + * { margin-top: 12px; }
nav summary { border: 1px solid var(--line); padding: 7px 10px; list-style: none; text-align: center; }
nav h3 { margin-bottom: 8px; }
.nav-item, .back {
  display: flex; gap: 9px; align-items: center; background: transparent; padding: 7px;
  width: 100%; text-align: left; border: 0; font-weight: 500;
}
.nav-item span:first-child, .back { color: var(--accent); }
.nav-item code { width: 32px; flex: none; font-size: 11px; color: var(--accent); text-transform: uppercase; }
.nav-item small { margin-left: auto; font-size: 16px; }
.nav-item[aria-current=true], .nav-item[aria-current=true]:hover:not(:disabled), .valid, .checkpoint {
  color: var(--accent); background: var(--tint); font-weight: 650;
}
.title { font-size: 21px; font-weight: 650; padding: 3px 6px; margin-left: -6px; border-color: transparent; }
.title:hover { border-color: var(--line); }
.uuid, .jump { padding: 0; text-align: left; width: fit-content; border: none; background: transparent; }
.uuid { color: var(--muted); font-size: 12px; user-select: all; }
.jump { color: var(--accent); }
.tag, .pill { font-size: 11px; border: 0; border-radius: 5px; background: var(--bg); padding: 3px 7px; }
.pill { color: var(--violet); background: var(--pill); border-radius: 100px; font-size: 13px; padding: 5px 11px; }
.pill small { color: inherit; opacity: .8; font-size: 11px; }
textarea { resize: vertical; width: 100%; }
.source, .editor { background: #142130; color: #ecf4ff; border: none; border-radius: 8px; }
.source { display: block; font-size: 13px; line-height: 1.65; tab-size: 2; padding: 14px; }
.editor > .row { padding: 8px 14px; border-bottom: 1px solid #304155; }
.editor small { color: #a3d8cf; }
textarea.source, pre { overflow-wrap: normal; overflow-x: auto; white-space: pre; }
.card, .link, .checkpoint { border: 1px solid var(--line); border-radius: 8px; padding: 12px; }
.card > code { display: block; margin-top: 6px; }
aside .row > span.end { color: var(--accent); font-size: 12px; }
.actions { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.actions button { padding: 8px 4px; }
.actions button:nth-child(n+3) { grid-column: span 2; }
.primary, .primary:hover:not(:disabled) { background: #007762; color: white; border-color: transparent; }
.primary:hover:not(:disabled) { background: #005b4d; }
.danger { color: var(--warn); }
.stack > .danger { align-self: flex-start; }
.stale { color: var(--muted); background: var(--bg); }
.invalid, [role=alert] { background: var(--error); color: var(--warn); max-height: 160px; overflow: auto; }
.entry { padding: 11px 0; border-bottom: 1px solid var(--line); }
.entry > div, .checkpoint > div { display: grid; font-size: 13px; }
.entry button, .checkpoint button { font-size: 12px; }
.entry > code { flex: none; width: 3em; }
dialog { width: min(1200px, 95vw); padding: 20px; background: var(--surface); border: 0; border-radius: 14px; color: inherit; }
dialog::backdrop { background: #081522aa; }
.preview { margin-top: 16px; display: grid; grid-template-columns: 30% 1fr; gap: 14px; }
.preview > * { overflow: auto; height: 70dvh; }
@media (max-width: 1050px) {
  .studio { grid-template-columns: 225px 1fr; overflow: auto; }
  nav, main, aside { overflow: visible; }
  aside.stack { grid-column: 1 / -1; display: grid; grid-template-columns: 1fr 1fr; }
  aside section:last-child { grid-column: 1 / -1; }
}
@media (max-width: 720px) {
  .studio { display: block; }
  nav { max-height: 35dvh; overflow: auto; }
  aside.stack { grid-template-columns: 1fr; }
  header { padding: 10px; gap: 6px; flex-wrap: wrap; }
  h1 { font-size: 15px; }
  .title { font-size: 16px; }
}
`;
