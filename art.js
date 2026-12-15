'use strict';
// UI icons share the same view box as the chat controls.
const shapes={
undo:'M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v2',redo:'m15 5 6 6-6 6m6-6H10a6 6 0 0 0-6 6v2',
folder:'M3 19V5q0-1 1-1h6l3 3h7q1 0 1 1v11q0 1-1 1H4q-1 0-1-1Z',
down:'m6 9 6 6 6-6',left:'m15 4-8 8 8 8',right:'m9 5 7 7-7 7',up:'m6 15 6-6 6 6',
download:'M12 3v12m-5-5 5 5 5-5M3 15v5q0 1 1 1h16q1 0 1-1v-5',
upload:'M12 16V3m-5 5 5-5 5 5M3 15v5q0 1 1 1h16q1 0 1-1v-5',
chat:'M5 4H19Q22 4 22 7V15Q22 18 19 18H10L4 22V18Q2 18 2 15V7Q2 4 5 4ZM7 9h10m-10 4h6',
palette:'M12 2a10 10 0 1 0 0 20q3 0 2-3t3-4q5 0 5-4Q21 3 12 2ZM7 11h.3M11 7h.3M16 8h.3M7 15h.3',
user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21q0-7 8-7t8 7',
users:'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2 21q0-7 7-7t7 7M16 4a4 4 0 0 1 0 8m2 3q4 1 4 6',
plus:'M12 4v16M4 12h16',minus:'M5 12h14',dots:'M5 12h.2M12 12h.2M19 12h.2',
eye:'M2 12q10-16 20 0-10 16-20 0Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
edit:'M14 4H5Q3 4 3 6V19Q3 21 5 21H18Q20 21 20 19V11M18 2l4 4-10 10-5 1 1-5Z',
pen:'m17 3 4 4-13 13-5 1 1-5ZM14 6l4 4',
text:'M4 7V4h16v3M12 4v16m-4 0h8',
photo:'M5 3H19Q21 3 21 5V19Q21 21 19 21H5Q3 21 3 19V5Q3 3 5 3ZM4 17l5-5 4 4 3-3 5 5M17 8a1.7 1.7 0 1 1-3.4 0 1.7 1.7 0 1 1 3.4 0',
sticker:'M21 13V9Q21 3 15 3H9Q3 3 3 9V15Q3 21 9 21H13Q21 20 21 13ZM13 21V17Q13 13 17 13H21M8 9h.1M14 9h.1M8 13q1.5 1.5 3 0',
call:'M5 3h4l2 5-3 3q2 4 6 5l3-3 5 3v3q-1 4-6 2Q4 17 3 6q0-2 2-3Z',
video:'M3 5h12v14H3zM15 10l6-4v12l-6-4',
pay:'M20 8V5H6q-3 0-3 3v10q0 2 2 2h15V8H4m17 4h-5q-2 2 0 4h5z',
loc:'M20 10q0 5-8 12-8-7-8-12a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
file:'M5 2h9l5 5v15H5zM14 2v6h5m-10 5h6m-6 4h4',
date:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM3 10h18M8 3v4m8-4v4',
time:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2',
fit:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
send:'M2 10l20-8-8 20-4-8zM10 14 21 3',check:'m4 12 5 5L20 6',
close:'M5 5l14 14M5 19 19 5',trash:'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3M10 10v7m4-7v7',
copy:'M9 9h12v12H9ZM5 15H3V3h12v2',menu:'M3 5h18M3 12h18M3 19h18',
search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6',
camera:'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
mic:'M9 6q0-4 3-4t3 4v6q0 4-3 4t-3-4ZM5 11v1a7 7 0 0 0 14 0v-1m-7 8v3',
smile:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM8 10h.1M16 10h.1M8 14q4 5 8 0',
sliders:'M4 7h6m5 0h5M4 17h10m5 0h1M10 4v6m5 4v6',
link:'m9 15 6-6M11 7l3-3a4.25 4.25 0 0 1 6 6l-4 4M13 17l-3 3a4.25 4.25 0 0 1-6-6l4-4',
mouse:'M12 2q7 0 7 8v4q0 8-7 8t-7-8v-4q0-8 7-8ZM12 7v3',
phone:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2Zm4 17h2',
save:'M3 3h14l4 4v14H3zM7 3v6h9V3M8 20v-7h8v7',
info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v6m0-10v.2'
};
const ic=(name,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${name=='dots'?3:1.8}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${shapes[name]}"/></svg>`;
const svgData=(v,body)=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${v}" height="${v}" viewBox="0 0 ${v} ${v}">${body}</svg>`);
const avatars=['#ffc27d','#96c9ef','#f6afbe','#9dd8bf','#cab5ed','#ffdf86','#9cdae0','#eba894'].map((bg,i)=>{
 const k=i%4, y=k===2?62:55, fur=['#fff3df','#627289','#fff8f2','#ba805c','#fac082','#505057','#fdf1cb','#fff8ef'][i],ink='#352e35';
 return svgData(100,`<rect width="100" height="100" fill="${bg}"/><g transform="translate(0 ${y-55})" stroke="${ink}" stroke-width="3.1" stroke-linejoin="round" stroke-linecap="round" fill="${fur}">
 <path d="M27 102q2-25 23-25t23 25" fill="${['#e46f47','#365277','#eb7081','#407972'][k]}"/>
 ${k==2?'<ellipse cx="34" cy="27" rx="10" ry="22" transform="rotate(-12 34 27)"/><ellipse cx="66" cy="27" rx="10" ry="22" transform="rotate(12 66 27)"/><path stroke="#ffb3b1" stroke-width="6" d="m32 18 3 15m33-15-3 15"/>':k==3?'<circle cx="24" cy="34" r="12"/><circle cx="76" cy="34" r="12"/>':'<path d="M17 48 20 17Q22 13 41 29M83 48 80 17Q78 13 59 29"/>'}
 <path d="M20 39Q9 53 16 68Q23 83 50 83T84 68Q91 53 80 39${k<2?'L79 26 64 30Q50 26 36 30L21 26':'Q71 27 50 27T20 39'}Z" stroke="none"/>
 <path d="M19 40Q9 53 16 68Q23 83 50 83T84 68Q91 53 81 40M${k<2?'37 29Q50 26 63 29':'19 40Q28 27 50 27T81 40'}" fill="none"/>
 ${k==0?'<path fill="#ed9850" stroke="none" d="M29 34q21-10 42 0l-4 10-10-10-6 11-8-11-6 10Z"/>':''}
 ${k==1||k==3?'<ellipse cx="50" cy="64" rx="16" ry="12" stroke="none" fill="#fff3de"/>':''}
 <path stroke-width="6" d="M34 53v3M66 53v3"/><path fill="${ink}" d="M47 60h6l-3 3Z"/><path fill="none" d="M42 64q4 6 8 0 4 6 8 0"/>
 <path stroke="#ff9784" stroke-width="5" d="M25 63h5m40 0h5"/></g>`)
});
// Hand-drawn sticker set with genuine transparency.
const stickers=['#fba34c','#9597af','#ffd592','#fac2aa'].map((fur,n)=>svgData(200,`
<g stroke-linecap="round" stroke-linejoin="round">
<path d="M45 79Q31 49 58 23L92 43Q110 39 128 46L159 29Q176 33 174 89Q207 138 161 150Q170 193 134 190H61Q29 192 36 138Q7 128 22 94Z" fill="white" stroke="white" stroke-width="11"/>
<g stroke="#542f22" stroke-width="5.3" fill="${fur}">
<path d="M69 130Q42 143 43 174Q43 188 66 183H142Q166 185 152 150L138 129"/>
<path d="M73 183q-2-40 30-40t28 40" fill="#fff5db" stroke="none"/>
<path d="M38 80Q38 46 53 26Q57 19 89 45Q109 42 128 49Q165 19 166 41L169 87Q202 147 109 149Q18 149 38 80Z"/>
<path stroke="none" fill="#fff6e2" d="M46 118Q48 104 75 104Q98 104 106 87Q121 105 148 105Q183 109 166 128Q142 154 76 143Q44 136 46 118Z"/>
<path d="M53 58 58 39 74 51M143 56 158 42 159 66" fill="#f38878" stroke="none"/>
<path d="m87 50 3 10m15-11v15m17-12-3 10" stroke="#794024"/>
<g fill="#462922" stroke="none">${n===1?'<path d="M69 92q9-13 19 0m36 0q9-13 19 0" stroke="#462922" fill="none" stroke-width="6"/>':'<ellipse cx="79" cy="90" rx="7" ry="9"/><ellipse cx="134" cy="90" rx="7" ry="9"/><path d="M77 87h.3M132 87h.3" stroke="#fff"/>'}
<ellipse cx="63" cy="105" rx="12" ry="6" fill="#fa9181"/><ellipse cx="148" cy="105" rx="12" ry="6" fill="#fa9181"/></g>
<path d="M96 106q0 27 11 26t10-26Z" fill="#eb736a"/><path d="M89 102q6 11 17-1 10 11 17 0" fill="#fff6e2"/>
<path d="M103 97h6l-3 3Z" fill="#462922"/>
<path d="M47 165Q14 138 16 90Q16 78 25 78Q27 68 36 73Q45 69 50 79Q61 97 55 106Q55 125 73 137" fill="${fur}"/>
<g stroke="none" fill="#ffb3a5"><circle cx="26" cy="90" r="4"/><circle cx="36" cy="85" r="4"/><circle cx="46" cy="91" r="4"/><ellipse cx="36" cy="102" rx="9" ry="8"/></g>
<path d="M151 147Q140 136 126 151T148 177" />
</g>
<g fill="${n===1?'#ff6476':'#ffda4d'}" stroke="white" stroke-width="3.5"><path d="M23 15q2 14 13 17Q24 34 21 49 18 36 7 34 19 30 23 15ZM186 46q0 13 12 16-11 2-14 16-3-14-12-17 10-2 14-15Z"/><path d="M99 15C91 1 74 12 99 28 124 12 109 0 99 15" fill="#ff6672"/></g></g>`));
