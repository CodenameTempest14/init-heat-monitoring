// Builds paper/Init_Research_Paper.docx and .pdf from content.mjs (CLAUDE.md rule 5).
// Short bond paper (Letter, 8.5 x 11 in), Times New Roman 12, 1.5 line spacing, 1 in margins.
// Run: node paper/build.mjs   (needs `npm install` at the repo root and Playwright's Chromium)
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, ImageRun, PageBreak, Tab,
  Footer, PageNumber, NumberFormat, Bookmark, InternalHyperlink, BorderStyle, ExternalHyperlink, TabStopType, LeaderType,
} from 'docx';
import { blocks as bodyBlocks, figures, meta } from './content.mjs';

const OUT = fileURLToPath(new URL('./', import.meta.url));
mkdirSync(OUT + 'build', { recursive: true });

// Front matter: Table of Contents and List of Tables and List of Figures, each on its own page after the title page.
// 'sec' = start of a new section (new page, own page numbering): title (no number), front matter (roman), body (1, 2, 3 ...).
if (bodyBlocks[0].t !== 'title' || bodyBlocks[1].t !== 'pb' || bodyBlocks[2].t !== 'abstract') throw new Error('content.mjs must start with the title block, a page break and the abstract block');
const blocks = [bodyBlocks[0], { t: 'sec' }, bodyBlocks[2], { t: 'pb' }, { t: 'toc' }, { t: 'pb' }, { t: 'lot' }, { t: 'pb' }, { t: 'lof' }, { t: 'sec' }, ...bodyBlocks.slice(3)];
const norm = (t) => String(t).replace(/\s+/g, ' ').trim();
// Entries come from the blocks themselves, so they cannot drift from the body. `find` says how to spot the line in the PDF text.
const idOf = new Map();
const entries = (() => {
  // The front matter itself is listed first, with fixed roman numerals (cover = I, abstract = II, contents = III, list of tables = IV, list of figures = V).
  const toc = [{ text: 'Cover Page', level: 0, label: 'I' }, { text: 'Abstract', level: 0, label: 'II' }, { text: 'Table of Contents', level: 0, label: 'III' }, { text: 'List of Tables', level: 0, label: 'IV' }, { text: 'List of Figures', level: 0, label: 'V' }];
  const tables = [], figs = []; let fn = 0, n = 0;
  // Every entry links to its target: `idOf` maps a block to the bookmark / anchor id placed on it (docx bookmark, PDF anchor).
  const mk = (b) => { const id = 't' + (++n); idOf.set(b, id); return id; };
  for (const [e, t] of [[toc[0], 'title'], [toc[1], 'abstract'], [toc[2], 'toc'], [toc[3], 'lot'], [toc[4], 'lof']]) { e.id = 'front-' + t; idOf.set(blocks.find((b) => b.t === t), e.id); }
  for (const b of bodyBlocks) {
    if (b.t === 'h1') toc.push({ text: b.y ? `${b.x}  ${b.y}` : b.x, level: 0, eq: norm(b.x), id: mk(b) });
    else if (b.t === 'h2') toc.push({ text: b.x, level: /^\d+\.\d+\.\d+/.test(b.x) ? 2 : 1, sw: norm(b.x).slice(0, 40), id: mk(b) });
    else if (b.t === 'refs') toc.push({ text: 'References', level: 0, eq: 'References', id: mk(b) });
    else if (b.t === 'table') tables.push({ text: b.cap, sw: norm(b.cap).slice(0, 30), id: mk(b) });
    else if (b.t === 'fig') { fn += 1; const t = `Figure ${fn}. ${figures[b.k].title}`; figs.push({ text: t, sw: norm(t).slice(0, 30), id: mk(b) }); }
  }
  return { toc, tables, figs };
})();
const ABS_TITLE = 'Abstract', TOC_TITLE = 'Table of Contents', LOT_TITLE = 'List of Tables', LOF_TITLE = 'List of Figures';
// Page of each entry, read from a first PDF pass (so the numbers are the PDF's real ones).
const pageNumbers = (pdfPath) => {
  const pages = execFileSync('pdftotext', ['-layout', pdfPath, '-'], { encoding: 'utf8', maxBuffer: 1e8 }).split('\f').map((p) => p.split('\n').map(norm).filter(Boolean));
  const start = pages.findIndex((ls) => ls.includes('Chapter 1'));
  if (start < 0) throw new Error('Chapter 1 heading not found in the PDF');
  if (pages[1][0] !== ABS_TITLE || pages.findIndex((ls) => ls[0] === TOC_TITLE) !== 2) throw new Error('the abstract must be exactly one page, right after the cover');
  if (pages.findIndex((ls) => ls[0] === LOF_TITLE) !== start - 1 || pages.findIndex((ls) => ls[0] === LOT_TITLE) !== start - 2) throw new Error('front matter is not exactly title + abstract + contents + list of tables + list of figures: it must stay one page each');
  let from = start;
  const where = (e) => {
    // printed number: Arabic numbering starts at 1 on the Chapter 1 page (index `start`)
    for (let p = from; p < pages.length; p++) if (pages[p].some((l) => (e.eq ? l === e.eq : l.startsWith(e.sw)))) { from = p; return p - start + 1; }
    throw new Error('not found in the PDF: ' + (e.eq || e.sw));
  };
  const out = new Map();
  for (const e of entries.toc) if (!e.label) out.set(e, where(e));
  for (const e of [...entries.figs, ...entries.tables]) { from = start; out.set(e, where(e)); }
  return out;
};

// 1. diagrams -> PNG (docx needs bitmaps)
const browser = await chromium.launch();
const pngs = {};
{
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  for (const [k, f] of Object.entries(figures)) {
    await page.setViewportSize({ width: f.w, height: f.h });
    await page.setContent(`<body style="margin:0">${f.svg}</body>`);
    pngs[k] = await page.screenshot({ clip: { x: 0, y: 0, width: f.w, height: f.h } });
    writeFileSync(`${OUT}build/fig-${k}.png`, pngs[k]);
  }
}

const FONT = 'Times New Roman';
const SZ = 24; // half-points: 12 pt
const LINE = 360; // 1.5 spacing
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// 2. DOCX
const run = (text, o = {}) => new TextRun({ text: String(text), font: FONT, size: o.size ?? SZ, bold: o.bold, italics: o.italics });
const para = (text, o = {}) => new Paragraph({
  alignment: o.align ?? AlignmentType.JUSTIFIED,
  spacing: { line: LINE, before: o.before ?? 0, after: o.after ?? 120 },
  indent: o.indent, keepNext: o.keepNext, pageBreakBefore: o.pb, frame: o.frame,
  children: Array.isArray(text) ? text : [run(text, o)],
});
// A reference line: a bullet, the citation text, and every web address as a real clickable link.
const refRuns = (x) => [run('•  '), ...x.split(/(https?:\/\/\S+)/).filter(Boolean).map((part) => /^https?:\/\//.test(part)
  ? new ExternalHyperlink({ link: part, children: [new TextRun({ text: part, font: FONT, size: SZ, color: '0563C1', underline: {} })] })
  : run(part))];
// Put a bookmark (the target of a contents link) around a block's first paragraph content.
const anchor = (b, kids) => (idOf.has(b) ? [new Bookmark({ id: idOf.get(b), children: kids })] : kids);
const center = (t, o = {}) => para(t, { ...o, align: AlignmentType.CENTER });
const cell = (t, o = {}) => new TableCell({
  width: { size: o.w, type: WidthType.DXA },
  margins: { top: 40, bottom: 40, left: 80, right: 80 },
  shading: o.head ? { fill: 'E7E7E7' } : undefined,
  children: [new Paragraph({ alignment: AlignmentType.LEFT, spacing: { line: 276 }, children: [run(t, { bold: o.head, size: 21 })] })],
});
const TOTAL = 9360; // 6.5 in of text width in DXA

// A contents line: text, dotted leader, page number (right tab in Word, flex leader in the PDF).
const tocLine = (e, pgNo, o = {}) => new Paragraph({
  alignment: AlignmentType.LEFT, keepLines: true,
  spacing: { line: 276, before: o.before ?? 0, after: 40 },
  indent: { left: 360 * (e.level ?? 0) + 360, hanging: 360, right: 700 },
  tabStops: [{ type: TabStopType.RIGHT, position: TOTAL, leader: LeaderType.DOT }],
  children: [new InternalHyperlink({ anchor: e.id, children: [run(e.text, { bold: e.level === 0 }), new TextRun({ children: [new Tab(), String(pgNo)], font: FONT, size: SZ })] })],
});

const buildAll = async (pg, pdfPath, docxPath) => {
  const P = (e) => (e.label ?? (pg ? pg.get(e) : '00'));
  const secs = [[]]; // children of the three sections: title, front matter, body
  let kids = secs[0];
  let figNo = 0;
  for (const b of blocks) {
    switch (b.t) {
      case 'sec': kids = []; secs.push(kids); break;
      case 'title':
        kids.push(center(anchor(b, [run(b.title, { bold: true, size: 32 })]), { before: 0 }), center(b.sub, { bold: true, size: 28, after: 200 }), center(b.status || '', { bold: true, size: 28, after: 400 }),
          center(b.field, { bold: true, after: 900 }), center('Researchers:'), ...b.researchers.map((r) => center(r, { bold: true })),
          center(b.school, { before: 360 }),
          // Adviser: in the middle between the researchers/school and the date (normal flow with a large space before it).
          center('Adviser:', { before: 3000, after: 0 }), center(b.coach, { bold: true, after: 0 }));
        // The month and year alone sit at the very bottom of the cover page (a frame anchored to the bottom margin).
        { const fr = { type: 'alignment', alignment: { x: 'center', y: 'bottom' }, anchor: { horizontal: 'margin', vertical: 'margin' }, width: 9360, height: 400 };
          kids.push(center(b.date, { frame: fr, after: 0 })); }
        break;
      case 'abstract':
        kids.push(center(anchor(b, [run(ABS_TITLE, { bold: true })]), { after: 240 }), para(b.x, { indent: { firstLine: 720 } }));
        // The keywords sit alone at the very bottom of the abstract page (a frame anchored to the bottom margin).
        { const fr = { type: 'alignment', alignment: { x: 'left', y: 'bottom' }, anchor: { horizontal: 'margin', vertical: 'margin' }, width: 9360, height: 700 };
          kids.push(para([run('Keywords: ', { bold: true }), run(b.kw)], { frame: fr, align: AlignmentType.LEFT, after: 0 })); }
        break;
      case 'toc':
        kids.push(center(anchor(b, [run(TOC_TITLE, { bold: true })]), { after: 240 }), ...entries.toc.map((e) => tocLine(e, P(e), { before: e.level === 0 ? 100 : 0 })));
        break;
      case 'lot':
        kids.push(center(anchor(b, [run(LOT_TITLE, { bold: true })]), { after: 160 }), ...entries.tables.map((e) => tocLine({ ...e, level: 0 }, P(e))));
        break;
      case 'lof':
        kids.push(center(anchor(b, [run(LOF_TITLE, { bold: true })]), { after: 160 }), ...entries.figs.map((e) => tocLine({ ...e, level: 0 }, P(e))));
        break;
      case 'pb': kids.push(new Paragraph({ children: [new PageBreak()] })); break;
      case 'h1': kids.push(center(anchor(b, [run(b.x, { bold: true })]), { after: 0 }), center(b.y, { bold: true, after: 240 })); break;
      case 'h2': kids.push(para(anchor(b, [run(b.x, { bold: true })]), { align: AlignmentType.LEFT, keepNext: true, before: 120 })); break;
      case 'p': kids.push(para(b.x, { indent: { firstLine: 720 } })); break;
      case 'ol': b.items.forEach((x, i) => kids.push(para(`${i + 1}. ${x}`, { indent: { left: 720, hanging: 360 } }))); break;
      case 'ul': b.items.forEach((x) => kids.push(para(`•  ${x}`, { indent: { left: 720, hanging: 360 } }))); break;
      case 'table': {
        kids.push(para(anchor(b, [run(b.cap, { bold: true })]), { align: AlignmentType.LEFT, keepNext: true, before: 120, after: 60 }));
        const n = b.head.length; const w0 = Math.floor(TOTAL / n);
        kids.push(new Table({
          width: { size: TOTAL, type: WidthType.DXA }, columnWidths: Array(n).fill(w0),
          rows: [new TableRow({ tableHeader: true, children: b.head.map((h) => cell(h, { w: w0, head: true })) }),
            ...b.rows.map((r) => new TableRow({ cantSplit: true, children: r.map((c) => cell(c, { w: w0 })) }))],
        }), para('', { after: 120 }));
        break;
      }
      case 'fig': {
        const f = figures[b.k]; figNo += 1;
        const wpx = 600; const hpx = Math.round((wpx * f.h) / f.w);
        kids.push(new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 120 }, children: anchor(b, [new ImageRun({ type: 'png', data: pngs[b.k], transformation: { width: wpx, height: hpx }, altText: { title: f.title, description: f.title, name: b.k } })]) }),
          center(`Figure ${figNo}. ${f.title}`, { bold: true, size: 22 }));
        break;
      }
      case 'refs':
        kids.push(center(anchor(b, [run('References', { bold: true })]), { after: 240 }));
        b.items.forEach((x) => kids.push(para(refRuns(x), { align: AlignmentType.LEFT, indent: { left: 720, hanging: 360 } })));
        break;
    }
  }
  const doc = new Document({
    creator: 'Init project', title: 'Init: Indoor Heat Index Tracker',
    styles: { default: { document: { run: { font: FONT, size: SZ } } } },
    // Section 1: title page, no number. Section 2: contents pages, upper-case roman numerals (the title page counts as I, so they start at II).
    // Section 3: the paper itself, Arabic numerals from 1 on Chapter 1.
    sections: secs.map((children, i) => ({
      properties: { page: {
        size: { width: 12240, height: 15840 }, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 },
        ...(i === 1 ? { pageNumbers: { start: 2, formatType: NumberFormat.UPPER_ROMAN } } : {}),
        ...(i === 2 ? { pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL } } : {}),
      } },
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: i === 0 ? [] : [new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 20 })] })] }) },
      children,
    })),
  });
  writeFileSync(docxPath, await Packer.toBuffer(doc));

  // PDF from the same blocks (HTML rendered by Chromium)
  const line = (e, pgNo, cls = '') => `<a class="tl ${cls}" href="#${e.id}"><span>${esc(e.text)}</span><i></i><b>${pgNo}</b></a>`;
  const at = (b) => (idOf.has(b) ? ` id="${idOf.get(b)}"` : '');
  let html = '', fn = 0;
  for (const b of blocks) {
    if (b.t === 'title') html += `<div class="c title"${at(b)}><p class="big">${esc(b.title)}</p><p class="mid">${esc(b.sub)}</p><p class="mid">${esc(b.status || '')}</p><p class="b sp">${esc(b.field)}</p><p>Researchers:</p>${b.researchers.map((r) => `<p class="b">${esc(r)}</p>`).join('')}<p class="sp2">${esc(b.school)}</p><div class="tmid"><div><p>Adviser:</p><p class="b">${esc(b.coach)}</p></div></div><div class="tbot"><p>${esc(b.date)}</p></div></div>`;
    else if (b.t === 'abstract') html += `<div class="abs"><h1${at(b)}>${ABS_TITLE}</h1><p class="ind">${esc(b.x)}</p><p class="kw"><b>Keywords:</b> ${esc(b.kw)}</p></div>`;
    else if (b.t === 'toc') html += `<h1${at(b)}>${TOC_TITLE}</h1>` + entries.toc.map((e) => line(e, P(e), `l${e.level}`)).join('');
    else if (b.t === 'lot') html += `<h1${at(b)}>${LOT_TITLE}</h1>` + entries.tables.map((e) => line(e, P(e), 'l1')).join('');
    else if (b.t === 'lof') html += `<h1${at(b)}>${LOF_TITLE}</h1>` + entries.figs.map((e) => line(e, P(e), 'l1')).join('');
    else if (b.t === 'pb') html += '<div class="pb"></div>';
    else if (b.t === 'sec') html += '<div class="pb"></div>'; // page numbers are stamped on afterwards (stamp-pagenumbers.py)
    else if (b.t === 'h1') html += `<h1${at(b)}>${esc(b.x)}${b.y ? '<br>' + esc(b.y) : ''}</h1>`;
    else if (b.t === 'h2') html += `<h2${at(b)}>${esc(b.x)}</h2>`;
    else if (b.t === 'p') html += `<p class="ind">${esc(b.x)}</p>`;
    else if (b.t === 'ol') html += '<div>' + b.items.map((x, i) => `<p class="li">${i + 1}. ${esc(x)}</p>`).join('') + '</div>';
    else if (b.t === 'ul') html += '<div>' + b.items.map((x) => `<p class="li">•&nbsp; ${esc(x)}</p>`).join('') + '</div>';
    else if (b.t === 'table') html += `<p class="cap"${at(b)}>${esc(b.cap)}</p><table><thead><tr>${b.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    else if (b.t === 'fig') { fn += 1; html += `<figure${at(b)}><img src="data:image/png;base64,${pngs[b.k].toString('base64')}"><figcaption>Figure ${fn}. ${esc(figures[b.k].title)}</figcaption></figure>`; }
    else if (b.t === 'refs') html += `<h1${at(b)}>References</h1>` + b.items.map((x) => `<p class="ref">•&nbsp; ${esc(x).replace(/(https?:\/\/\S+)/g, '<a href="$1">$1</a>')}</p>`).join('');
  }
  const css = `@page{size:8.5in 11in;margin:1in}
body{font:12pt/1.5 "Times New Roman",Times,serif;margin:0}
p{margin:0 0 6pt;text-align:justify}.ind{text-indent:.5in}.c{text-align:center}.c p{text-align:center}
.title{position:relative;height:8.8in;display:flex;flex-direction:column;overflow:hidden}.title .tmid{flex:1;display:flex;align-items:center;justify-content:center}.title .tbot{margin-top:auto}.title .big{font-size:16pt;font-weight:700;margin-top:0}.title .mid{font-size:14pt;font-weight:700}.b{font-weight:700}.sp{margin-top:.6in;margin-bottom:.5in}.sp2{margin-top:.25in}
h1{font-size:12pt;text-align:center;margin:0 0 12pt}h2{font-size:12pt;margin:6pt 0 3pt;break-after:avoid}
.li{margin-left:.5in;text-indent:-.25in}.ref{margin-left:.5in;text-indent:-.25in;text-align:left}.ref a{color:#0563C1;text-decoration:underline;word-break:break-all}
.abs{position:relative;height:8.8in;overflow:hidden}.abs .kw{position:absolute;bottom:0;left:0;right:0;text-align:left;margin:0}
.pb{break-after:page}
.tl{color:inherit;text-decoration:none;display:flex;align-items:flex-end;line-height:1.15;margin:0 0 2pt}.tl span{padding-right:4pt;max-width:5.7in}.tl i{flex:1;border-bottom:1.5px dotted #000;margin:0 3pt 4pt;min-width:12pt}.tl b{font-weight:400}
.tl.l0{font-weight:700;margin-top:5pt;padding-left:.25in}.tl.l0 b{font-weight:700}.tl.l1{padding-left:.5in}.tl.l2{padding-left:.75in}
.sub{font-weight:700;text-align:left;margin:0 0 3pt}.sub.gap{margin-top:12pt}
table{border-collapse:collapse;width:100%;font-size:10.5pt;line-height:1.15;margin-bottom:10pt}th,td{border:1px solid #000;padding:2pt 4pt;text-align:left;vertical-align:top}th{background:#e7e7e7}tr{break-inside:avoid}thead{display:table-header-group}
.cap{font-weight:700;text-align:left;break-after:avoid;margin-bottom:3pt}
figure{margin:6pt 0;text-align:center;break-inside:avoid}figure img{width:6.5in}figcaption{font-size:11pt;font-weight:700}`;
  const page = await browser.newPage();
  await page.setContent(`<html><head><meta charset="utf-8"><style>${css}</style></head><body>${html}</body></html>`);
  await page.pdf({ path: pdfPath, format: 'Letter', margin: { top: '1in', bottom: '1in', left: '1in', right: '1in' }, printBackground: true });
  // Cover: counts as page i, no number shown. Front pages: ii to v. Chapter 1 onwards: 1, 2, 3 ... (Chromium cannot restart its page counter.)
  if (pg) execFileSync('python', ['-I', OUT + 'stamp-pagenumbers.py', pdfPath, '5']); // 5 = cover + abstract + contents + list of tables + list of figures
  await page.close();
  return fn;
};

// Pass 1 finds where each heading, table and figure lands in the PDF; pass 2 writes the real page numbers into both files.
await buildAll(null, OUT + 'build/pass1.pdf', OUT + 'build/pass1.docx');
const pg = pageNumbers(OUT + 'build/pass1.pdf');
const fn = await buildAll(pg, OUT + 'Init_Research_Paper.pdf', OUT + 'Init_Research_Paper.docx');
const check = pageNumbers(OUT + 'Init_Research_Paper.pdf');
const moved = [...pg].filter(([e, p]) => check.get(e) !== p);
if (moved.length) throw new Error('page numbers moved between the two passes: ' + moved.map(([e]) => e.text).join('; '));
await browser.close();
console.log('built', meta.version, 'figures', fn, 'contents entries', entries.toc.length, 'tables', entries.tables.length);
