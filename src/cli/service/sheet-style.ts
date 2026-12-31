import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// The dress of a sheet, on a screen, a phone and paper: ink on white paper, one dark red for what is ruled or headed,
// and the game's own two faces of type carried in the page, since a page handed over may call for nothing.
export class SheetStyle {
  private static kept?: string;
  static css(): string { return this.kept ??= this.fonts() + this.rules; }
  private static fonts(): string {
    return [['Sheet Serif', 'newsreader-normal-latin'], ['Sheet Sans', 'source-sans-3-normal-latin']].map(([name, file]) => {
      const at = resolve(import.meta.dir, `../../../web/reader/fonts/${file}.woff2`);
      return existsSync(at) ? `@font-face{font-family:"${name}";font-weight:200 900;src:url(data:font/woff2;base64,${
        readFileSync(at).toString('base64')}) format("woff2")}` : '';
    }).join('');
  }
  private static readonly rules = `
:root{--ink:#1f2426;--soft:#5a6265;--rule:#d5d2c8;--red:#7c2f25;--serif:"Sheet Serif",Georgia,serif;
 --sans:"Sheet Sans",system-ui,sans-serif}
*{box-sizing:border-box;margin:0;padding:0}
body{background:#dedad0;color:var(--ink);font:400 16px/1.42 var(--serif);overflow-wrap:break-word;
 -webkit-print-color-adjust:exact;print-color-adjust:exact}
main{max-width:56rem;margin:2rem auto;background:#fffefb;padding:2.75rem 3rem 2rem;box-shadow:0 1px 14px #0003}
header{display:flex;gap:1.9rem;align-items:stretch}
.face{width:12.5rem;height:15.5rem;flex:none;position:relative;overflow:hidden;background:#111}
.face img{display:block;width:100%;height:100%;object-fit:cover}
.who{flex:1;min-width:0;display:flex;flex-direction:column}
h1{font-size:3.1rem;font-weight:500;line-height:1;letter-spacing:-.02em}
.line{font:500 .98rem/1.35 var(--sans);color:var(--red);margin:.5rem 0 .7rem}
.told{font-size:1.06rem;line-height:1.45;margin-bottom:1rem}
small,.key,footer{font:400 .8rem/1.4 var(--sans);color:var(--soft)}
.vitals{display:flex;margin-top:auto;border-block:1.5px solid var(--ink)}
.vitals div{flex:1 1 0;padding:.5rem .2rem .45rem .8rem;border-left:1px solid var(--rule)}
.vitals div:first-child{border:0;padding-left:0}
dt,.qualities h3{font:600 .69rem/1.3 var(--sans);letter-spacing:.02em;color:var(--soft)}
.vitals dd{font-size:1.5rem;font-weight:500;line-height:1.2;white-space:nowrap}
.vitals small{display:block}
.meter{display:block;height:4px;margin:.2rem .6rem .15rem 0;background:var(--rule)}
.meter span{display:block;height:100%;background:var(--red)}
ul{list-style:none}
.qualities{display:grid;grid-template-columns:repeat(6,1fr);gap:.6rem;margin-top:1.4rem}
.qualities li{border:1px solid var(--rule);border-top:3px solid var(--red);padding:.55rem .3rem .5rem;text-align:center}
.qualities b{display:block;font-size:2rem;font-weight:500;line-height:1.15}
.qualities span{font:600 .9rem/1.3 var(--sans)}
.qualities em{display:block;font-size:.92rem;line-height:1.25;color:var(--soft)}
.qualities small{display:block;color:var(--red)}
.key{margin-top:.55rem}
.halves{columns:2;column-gap:2.2rem}
section{margin-top:1.55rem}
.halves section{margin:0;padding-top:1.55rem;break-inside:avoid}
h2{font-size:1.3rem;font-weight:600;line-height:1.2;color:var(--red);border-bottom:1.5px solid var(--red);
 padding-bottom:.2rem;margin-bottom:.15rem;break-after:avoid}
section h3{font-size:1.04rem;font-weight:600;margin:.95rem 0 0;break-after:avoid}
h3 small{font-weight:400;margin-left:.25rem}
li{border-bottom:1px solid var(--rule);padding:.42rem 0;break-inside:avoid}
li div{font-size:.95rem;line-height:1.38}
strong{font-weight:600}
li small{margin-left:.2rem}
.figures li{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:0 .8rem}
.figures b{font-weight:600;flex:1 1 0}
.figures i{font:600 .95rem/1.4 var(--sans);font-variant-numeric:tabular-nums;max-width:55%;text-align:right}
.figures div{flex-basis:100%;color:var(--soft)}
.figures.pair i{font-weight:400;color:var(--soft);font-size:.85rem}
.said{display:grid;grid-template-columns:7.2rem 1fr;font-size:.97rem}
.said dt,.said dd{border-bottom:1px solid var(--rule);padding:.42rem 0}
.said dt{font:600 .84rem/1.6 var(--sans);letter-spacing:0;color:var(--ink);padding-right:.6rem}
.nature{padding-top:.2rem}
.nature div{display:grid;grid-template-columns:5.2rem 1fr;padding:.22rem 0}
.nature dt{font-size:.84rem;line-height:1.6;letter-spacing:0;color:var(--ink)}
.pair{columns:2;column-gap:2.2rem}
.slots{float:right;color:var(--red);font:400 .8rem/1.6 var(--sans);letter-spacing:.12em;margin-left:.5rem}
h3 .slots{float:none;margin:0}
.later{color:var(--soft)}
footer{border-top:1px solid var(--rule);margin-top:2rem;padding-top:.7rem}
@media screen and (max-width:44rem){
 main{margin:0;padding:1.25rem 1.1rem;box-shadow:none}
 header{display:block}
 .face{width:7rem;height:8.7rem;float:left;margin:0 1rem .6rem 0}
 .who{display:block}h1{font-size:2.3rem}.told{font-size:1rem}
 .vitals{clear:both;flex-wrap:wrap}.vitals div{flex:1 0 33%;padding:.45rem 0 .4rem;border:0}
 .qualities{grid-template-columns:repeat(3,1fr);gap:.5rem}
 .halves,.pair{columns:1}
}
@page{size:auto;margin:12mm 13mm 14mm;@bottom-right{content:counter(page) " / " counter(pages);font:8pt sans-serif}}
@media print{
 body{background:none;font-size:9.3pt;line-height:1.3}
 main{max-width:none;margin:0;padding:0;box-shadow:none;background:none}
 html{font-size:9.5pt}
 header,.qualities,.vitals{break-inside:avoid}
 li{padding:.28rem 0}.said dt,.said dd{padding:.28rem 0}section{margin-top:1rem}.halves section{margin:0;padding-top:1rem}
 .key,footer{break-before:avoid}footer{margin-top:1rem}
 footer{break-inside:avoid}footer span{display:none}
}
`;
}
