// The same self-contained snapshot on screen and paper. Let long lists cross a sheet boundary between entries.
export const printStyle = `
*{box-sizing:border-box}
body{margin:0;background:#eeeae1;color:#222a2d;font:16px/1.4 Georgia,serif;overflow-wrap:anywhere}
main{max-width:52rem;margin:2rem auto;background:#fffefa;padding:4%;border-top:5px solid #80372c}
h1,h2,p,ul{margin:0;padding:0}
h1{font-size:2.35em;line-height:1.15;letter-spacing:-.025em;margin:.15em 0}
h2,header small{color:#80372c;text-transform:uppercase;letter-spacing:.13em;font:700 .8em/1.4 sans-serif}
h2{border-bottom:1.25pt solid;margin:1.45em 0 .2em;padding-bottom:.3em;break-after:avoid}
.facts{display:flex;flex-wrap:wrap;gap:.4em 1.5em;border-block:1.5pt solid;padding:.65em 0;margin:1em 0}
small,footer,table,.facts{font:normal .88em/1.35 system-ui,sans-serif;font-variant-numeric:tabular-nums}
small,footer{color:#49565b}
table{width:100%;border-collapse:collapse;text-align:right}
th:first-child{text-align:left}
li,td,th{border-bottom:1px solid #c9c8bf;padding:.36em 0}
li{list-style:none;break-inside:avoid}
li:last-child{border:0}
li small,th small{margin-left:.5em}
li div{font-size:.94em}
footer{border-top:1.25pt solid;margin-top:2em;padding-top:.65em}
@media print, (min-width:42rem){.paired ul{columns:2;column-gap:1.5em}}
@media(max-width:32rem){main{margin:0}header small{font-size:.72em}th small{display:block;margin:0}table{font-size:.8em}}
@page{margin:13mm 14mm 16mm;@bottom-left{content:"KYRIE     /     CHARACTER RECORD";font:8pt sans-serif}
@bottom-right{content:counter(page) "  /  " counter(pages);font:8pt sans-serif}}
@media print{
 body,main{background:white;margin:0;padding:0;max-width:none}
 body{font-size:10pt;line-height:1.27}
 section:has(li:last-child:nth-child(-n+4)){break-inside:avoid}
 header,table,footer{break-inside:avoid}
 footer span{display:none}
 li,td,th{padding:.26em 0}
 h2{margin-top:1em}
}
`;
