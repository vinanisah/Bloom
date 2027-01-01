const palettes=[
['#393663','#a77fae','#ffc5b2','#706394','#544678','#423961','#5f527e','#43375c'],
['#ffd4df','#ffe6c6','#fff2c6','#c794ba','#b27ca3','#84658d','#e5aabb','#b886a9'],
['#a8d8fa','#d3effd','#fff7df','#9aafe0','#8294be','#536e9a','#a8d7be','#74afab'],
['#b7dedf','#f8e3c7','#ffe3a2','#95a8b6','#7f8ca6','#5e6986','#cfce9f','#8daf91'],
['#efacbe','#ffb7a8','#ffe3b5','#b77da4','#995e91','#6e4a7d','#c487a3','#965987'],
['#171830','#39345f','#946693','#494273','#37325c','#242440','#554979','#302d51']];
export function paint(cv,phase,world,chart,stars,pct,season,astroBunny){
const cx=cv.getContext('2d');if(!cx)return;
const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
const ratio=Math.min(devicePixelRatio||1,2);cv.width=Math.round(w*ratio);cv.height=Math.round(h*ratio);cx.setTransform(ratio,0,0,ratio,0,0);
const p=palettes[phase],dark=phase===5||phase===0,dusk=phase===4;
let seed=135;function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
const oval=(x,y,a,b,col,ang=0)=>{cx.beginPath();cx.ellipse(x,y,a,b,ang,0,Math.PI*2);cx.fillStyle=col;cx.fill()};
const poly=(pts,col)=>{cx.fillStyle=col;cx.beginPath();pts.forEach(([x,y],i)=>i===0?cx.moveTo(x,y):cx.lineTo(x,y));cx.closePath();cx.fill()};
const box=(x,y,a,b,col)=>{cx.fillStyle=col;cx.fillRect(x,y,a,b)};
const line=(pts,col,size=1)=>{cx.beginPath();pts.forEach(([x,y],i)=>i?cx.lineTo(x,y):cx.moveTo(x,y));cx.strokeStyle=col;cx.lineWidth=size;cx.stroke()};
const star=(x,y,s,c)=>{poly([[x,y-s],[x+s*.23,y-s*.22],[x+s*.7,y],[x+s*.23,y+s*.2],[x,y+s],[x-s*.24,y+s*.22],[x-s*.7,y],[x-s*.23,y-s*.22]],c)};
function flag(x,y,size){line([[x,y],[x,y-size]],p[5],1.4);poly([[x,y-size],[x+.67*size,y-.84*size],[x,y-.62*size]],'#fff3d1');poly([[x,y-size],[x+.32*size,y-.92*size],[x,y-.62*size]],'#e66480')}
const glow=(x,y,r,col)=>{const g=cx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');box(x-r,y-r,2*r,2*r,g)};
const sky=cx.createLinearGradient(0,0,0,h*.72);sky.addColorStop(0,p[0]);sky.addColorStop(.61,p[1]);sky.addColorStop(1,p[2]);box(0,0,w,h,sky);
const sw=w<590,unit=Math.min(w/640,h/318,1.22),base=h*.825,top=h*.425,mx=w*.61;
const sx=w*[.77,.76,.565,.745,.775,.545][phase],sy=h*[.55,.52,.18,.32,.54,.16][phase];

const space=world===2, snowy=world===6||season===4, sea=world===5, farm=world===7;
const grass=snowy?(dark?'#8b8fbc':'#e1ecff'):season===3?(dark?'#925c62':'#db9164'):season===2||farm?(dark?'#44646a':'#9fbd7a'):sea?(dark?'#455083':'#96caca'):world===3||season===1?(dark?'#975b90':'#edabc0'):p[6];
if(space){const g=cx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#201d4c');g.addColorStop(.7,p[4]);g.addColorStop(1,'#cb8dbe');box(0,0,w,h,g);glow(w*.7,h*.38,h*.67,'#cb70df73')}
if(dark||dusk||space){
for(let i=0;i<(dark||space?150:48);i++){let x=w*rand(),y=rand()*h*.65;if(x<w*.45)continue;oval(x,y,.3+rand()*.8,.72,dark||space?'#fff4eba8':'#fffbe8ba')}
}
if(space){
const a=w*.65,b=h*.158;cx.save();cx.translate(a,b);cx.rotate(-.34);oval(0,0,43*unit,9*unit,'#fad2b39c');oval(0,0,23*unit,23*unit,'#f6b88e');oval(0,4*unit,44*unit,4*unit,'#ffddb7');cx.restore();
oval(.465*w,h*.36,11*unit,11*unit,'#aaddeb')
}
if(world===1||space||farm||dark||stars){
const ww=h*.29,X=w*.867,Y=h*.212,xy=chart.pts.map(([x,y])=>[X+x*ww,Y+y*ww]);
const tone=dark||space||dusk?'#fff3c7':'#624b87';
cx.globalAlpha=.68;
for(const indices of chart.lines)line(indices.map(i=>xy[i]),tone,1);
cx.globalAlpha=1;
xy.forEach(([x,y],i)=>{let r=Math.max(1,2.3-chart.stars[i][3]*.26);if(i<stars){glow(x,y,9,'#ffbb55fa');star(x,y,5,'#fff7c5')}else oval(x,y,r,r,tone)});
for(let i=xy.length;i<Math.min(stars,xy.length+24);i++)star(w*(.49+.25*rand()),h*(.08+.26*rand()),4,'#fff3bc');
}
if(space){}else if(phase===5){
glow(sx,sy,62,'#ffcf9b65');const r=Math.min(23,w*.05);cx.beginPath();cx.arc(sx,sy,r,Math.PI*.08,Math.PI*1.48);cx.bezierCurveTo(sx-r*.54,sy+r*.22,sx+r*.49,sy+r*.58,sx+r*.975,sy+r*.25);cx.fillStyle='#ffeab9';cx.fill()
}else if(phase===0){glow(sx,sy,w*.32,'#ffceac94')}
else{const r=Math.min(28,w*.052);glow(sx,sy,r*3.3,'#fff6abdf');oval(sx,sy,r,r,'#fff4bc')}
function cloud(x,y,s){cx.save();cx.translate(x,y);cx.scale(s,s);cx.beginPath();cx.moveTo(-42,0);cx.bezierCurveTo(-40,-7,-35,-10,-24,-9);cx.bezierCurveTo(-20,-21,0,-21,4,-13);cx.bezierCurveTo(14,-16,23,-8,23,-5);cx.quadraticCurveTo(38,-5,42,0);cx.fillStyle=dark?'#c4b5dc35':'#fff9edb0';cx.fill();cx.restore()}
if(!space){cloud(w*.62,h*.4,unit*.86);cloud(w*.147,h*.52,unit*.68);cloud(w*.916,h*.466,unit);}
function peak(x,y,r,col,shadow,cap){
const rise=base-y;
poly([[x-r,base+5],[x-r*.58,y+rise*.54],[x-r*.3,y+rise*.26],[x,y],[x+r*.36,y+rise*.37],[x+r*.54,y+rise*.48],[x+r,base+5]],col);
poly([[x,y],[x+r*.36,y+rise*.37],[x+r*.54,y+rise*.48],[x+r,base+5],[x+r*.24,base+5],[x+r*.07,y+rise*.46],[x+r*.12,y+rise*.33]],shadow);
if(cap)poly([[x-r*.3,y+rise*.26],[x,y],[x+r*.29,y+rise*.3],[x+r*.143,y+rise*.22],[x+r*.09,y+rise*.28],[x-r*.02,y+rise*.17],[x-r*.18,y+rise*.29],[x-r*.195,y+rise*.23]],dark?'#bfb2db':'#fff7f1')
}
if(!sea){cx.globalAlpha=.58;for(const [x,y] of [[.05,.55],[.32,.54],[.61,.55],[.94,.47]])peak(w*x,h*y,w*.235,p[3],p[4],true);
cx.globalAlpha=.85;peak(w*.223,h*.565,w*.24,p[3],p[4],true);peak(w*.89,h*.585,w*.245,p[4],p[5],false);cx.globalAlpha=1;
peak(mx,top,w*.257,p[3],p[4],true);peak(w*.075,h*.695,w*.21,p[4],p[5],false);
flag(mx,top,20*unit)}else{
box(0,h*.61,w,h*.39,dark?'#3a4a74':'#67b9cb');
for(let b=0;b<86;b++)box(w*rand(),h*(.62+rand()*.2),4+rand()*22,1,'#ffefcf99');
poly([[.64*w,.69*h],[.707*w,.69*h],[.693*w,.716*h],[.65*w,.716*h]],p[5]);poly([[.675*w,.68*h],[.675*w,.47*h],[.645*w,.68*h]],'#fff3dd');poly([[.679*w,.68*h],[.679*w,.54*h],[.698*w,.68*h]],'#ee8095') }
for(let i=0;i<3;i++){cx.beginPath();cx.moveTo(0,h);cx.lineTo(0,base-h*(.11-i*.06));cx.bezierCurveTo(w*.33,base+h*(.03+i*.035),w*.64,base-h*(.18-i*.076),w,base-h*(.075-i*.029));cx.lineTo(w,h);cx.closePath();cx.fillStyle=[sea?(dark?"#525a8c":"#98d5db"):p[5],sea?"#ffe2b0":p[7],grass][i];cx.fill()}
const tree=(x,y,s,c)=>{box(x-s*.027,y-s*.28,s*.054,s*.28,p[5]);for(let j=0;j<3;j++){let t=y-s+j*s*.21;poly([[x,t],[x-(.155+j*.037)*s,t+s*.46],[x,t+s*.417],[x+(.155+j*.037)*s,t+s*.46]],c)}};
if(!space&&!sea)for(const [x,s] of [[.014,76],[.066,50],[.132,66],[.177,46],[.656,53],[.701,38],[.925,65],[.976,88]])tree(x*w,h*(.817+rand()*.036),s*unit,p[5]);

if(farm)for(let i=0;i<5;i++)line([[0,h*(.84+.03*i)],[w*.32,h*(.85+.025*i)],[w*.54,h*(.92+.015*i)]],'#e6d7858d',3);
if(snowy){for(let i=0;i<89;i++)oval(w*rand(),h*rand(),1.6,1.6,'#ffffffba')}
if(world===3||season===1||season===3){
for(const x of [.05,.35,.752,.977]){let y=h*(x===.752?.825:.88);box(w*x-4,y-73*unit,8,75*unit,p[5]);for(let i=0;i<25;i++){const a=w*x+(rand()-.5)*45*unit,b=y-(55+rand()*36)*unit;oval(a,b,(14+rand()*7)*unit,16*unit,season===3?['#dd7c58','#ed995f','#ffd587'][i%3]:['#df8fb4','#f7b1c9','#ffc9d5'][i%3])}}
for(let i=0;i<55;i++)oval(w*rand(),(.41+.56*rand())*h,3,1.5,'#ffdde3',rand()*3)
}
let coords=[];for(let i=0;i<=60;i++){const q=i/60;coords.push([w*(.41+.20*q+.066*Math.sin(4*Math.PI*q)*(1-q*.56)),h*(.934-(sea?.175:.51)*q)])}
cx.lineCap='round';cx.setLineDash([.8,6]);line(coords,'#fff9ee',2.6);cx.setLineDash([]);line(coords.slice(0,1+Math.round(pct*.6)),'#eb608f',2.4);
for(let i of [20,40])flag(...coords[i],12*unit);
if(world===1||space){
cx.save();cx.translate(w*.84,h*.838);cx.scale(unit,unit);
oval(0,0,56,6,'#30143325');
const shell=dark?'#c5b7db':'#fff1e6',steel=dark?'#656390':'#a8779c',night=p[5],glass=dark||dusk?'#ffdb86':'#95c1d6';
box(-36,-33,72,33,shell);box(14,-33,22,33,dark?'#8a7fac':'#e7b4c3');box(-42,-37,84,6,night);
cx.save();cx.translate(-7,-50);cx.rotate(-.55);box(-4,-5,57,10,night);box(23,-8,30,16,shell);box(26,-8,4,16,steel);box(49,-10,6,20,night);cx.restore();
cx.beginPath();cx.arc(0,-37,35,Math.PI,2*Math.PI);cx.fillStyle=steel;cx.fill();
cx.beginPath();cx.moveTo(-33,-37);cx.quadraticCurveTo(-32,-68,-2,-72);cx.quadraticCurveTo(-17,-61,-13,-37);cx.fillStyle=shell;cx.fill();
cx.beginPath();cx.moveTo(1,-72);cx.quadraticCurveTo(23,-62,19,-37);cx.lineTo(28,-37);cx.quadraticCurveTo(30,-64,1,-72);cx.fillStyle=night;cx.fill();
box(-38,-40,76,4,shell);box(-9,-16,18,16,night);oval(0,-16,9,9,night);oval(4,-8,1.5,1.5,glass);
for(const x of [-23,23]){oval(x,-18,7,7,night);oval(x,-18,5.5,5.5,glass);line([[x,-23],[x,-13]],steel);line([[x-5,-18],[x+5,-18]],steel);if(dark||dusk)glow(x,-18,15,'#ffc16b90')}
cx.restore();

}else if(sea){
cx.save();cx.translate(w*.88,h*.863);cx.scale(unit,unit);
line([[0,0],[-3,-37],[3,-79]],'#9c6361',6);
for(let j=0;j<7;j++){const a=Math.PI*j/6;cx.beginPath();cx.moveTo(2,-79);cx.quadraticCurveTo(38*Math.cos(a),-125+36*Math.sin(a),53*Math.cos(a),-68+36*Math.sin(a));cx.quadraticCurveTo(22*Math.cos(a),-98+29*Math.sin(a),2,-79);cx.fillStyle=j%2?'#578b84':'#38676d';cx.fill()}cx.restore();
}else{
cx.save();cx.translate(w*.855,h*.845);cx.scale(unit,unit);oval(3,0,56,6,'#3913331a');
box(-40,-43,81,44,dark?'#b490b8':'#ffeaca');box(-26,-75,11,32,p[5]);
poly([[-53,-39],[0,-82],[52,-39]],dark?'#814969':'#bf637d');
poly([[-54,-40],[-47,-40],[0,-76],[46,-40],[54,-40],[0,-85]],snowy?'#ffffff':'#ffbca5');
box(-9,-23,18,24,p[5]);oval(5,-11,1.7,1.7,'#fff2ab');
for(let x of [-26,26]){box(x-8,-28,16,18,p[5]);box(x-6,-26,12,14,dark||dusk?'#ffdc7f':'#f9ae91');line([[x,-26],[x,-11]],p[5]);line([[x-6,-19],[x+6,-19]],p[5]);if(dark||dusk)glow(x,-18,20,'#ffe681af')}
oval(0,-49,6,6,'#fff7ad');cx.restore()
}
for(let i=0;i<55;i++){const x=w*rand(),y=h*(.85+.14*rand());if(x>w*.18&&x<w*.58)continue;const s=rand()*1.6+.6;oval(x,y,s,s*.95,i%2?'#fddbaa':'#fff4ed');oval(x+s,y-s,s,s,i%3?'#ffcfde':'#ffd36d')}
cx.save();const [hx,hy]=coords[Math.round(pct*.6)];cx.translate(hx,hy);const k=Math.max(.71,unit)*(pct>78?.82:1);cx.scale(k,k);oval(1,0,24,4,'#40173829');
if(space||astroBunny){oval(0,-28,27,32,'#93e4ff88');oval(0,-28,25,30,'#effaff7d');oval(16,-45,3,5,'#ffffffc9',-.5);box(-17,-12,34,4,'#9cc1e8')}
const fur='#fff7f1',pink='#ffacc3',rose='#bd5079',eye='#623951';
oval(-9,-6,7,6,fur);oval(0,-10,12,13,pink);oval(-7,-2,6,3,fur);oval(8,-2,6,3,fur);
for(const x of [-7,7]){oval(x,-39,5,13,fur,x*.026);oval(x,-39,2.5,9,pink,x*.026)}
oval(0,-25,16,13,fur);
for(const x of [-6,7]){oval(x,-26,1.55,2,eye);oval(x*1.5,-22,3,1.65,'#ffbac8')}
line([[-1,-23],[.5,-22],[2,-23]],eye,1);
oval(-12,-33,5,4,rose,.48);oval(-5,-34,5,4,rose,-.48);oval(-8.5,-33,2.5,2.5,pink);
oval(-6,-10,4,4,fur);oval(8,-10,4,4,fur);star(2,-11,6,'#fff4ad');cx.restore();
}
