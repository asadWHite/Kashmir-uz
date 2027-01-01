const $=id=>document.getElementById(id), can=$('scene'),ctx=can.getContext('2d');
const models=[
['Kapuchino','#bc9d84'],['Zumrad','#24544a','#c16a40'],['Karamel','#b67643'],['Mokko','#865e48','#bd6543'],['To‘q mokko','#604437'],['Baxmal','#244d40'],['Kulrang','#968b81'],['Nuqtali','#9e9791'],['Bej','#cfb598'],['Grafit','#44454b','#ceb9a0'],['Oltin','#634534','#cc9d56'],['Bordo','#753240','#eadac0']];
const colors=[['Asl rang',''],['Sutrang','#f3e6d1'],['Qahva','#b79880'],['Mokko','#795641'],['Zumrad','#245448'],['Grafit','#41434d'],['Bordo','#752838']];
const fabrics=['Asl mato','Baxmal','Satin','Blackout'],sheers=['Oq','Krem','Yengil','Tyulsiz'],rails=['Oddiy','Yashirin','Bronza'],lights=['Tong','Kunduz','Shom','Tun'];
const defaultBox=[.102,.139,.898,.83], ownBox=[.17,.18,.83,.8];
let s={model:0,color:0,fabric:0,sheer:2,rail:0,light:1,opening:47},box=defaultBox.slice(),spin=false,angle=0,compare=false,editing=false,photo=null,full=false;
let room=new Image(),dirty=false,grain, timer;
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h)),{sin,cos,pow,PI}=Math;
function rgb(hex){return hex.slice(1).match(/../g).map(x=>parseInt(x,16))}
function shade(base,b,shine=0){return 'rgb('+base.map((v,i)=>Math.round(v*b+shine*(1-.09*i))).join(',')+')'}
function canvas(w,h){const t=document.createElement('canvas');t.width=w;t.height=h;return t}
function noise(){
 const t=canvas(160,160),g=t.getContext('2d'),im=g.createImageData(160,160);let seed=1317;
 for(let i=0;i<im.data.length;i+=4){
 seed=seed*16807%2147483647;const v=seed%255;im.data.set([v,v,v,255],i)}
 g.putImageData(im,0,0);return t
}
const texture=noise();
function material(index){
 let m=models[index],c=colors[s.color][1]||m[1];
 return [rgb(c),rgb(m[2]||c)]
}
function swatch(c,d,f=0,style=0){
 let t=canvas(205,156),g=t.getContext('2d'),a=rgb(c),b=rgb(d||c),im=g.createImageData(205,156),n=0;
 for(let y=0;y<156;y++){
 for(let x=0;x<205;x++){
 let u=style===2?(x+y*.61+32*sin(x*.026+y*.009)+24*sin(y*.04))*0.064:(x-y*.058+3*sin(y*.012+x*.05))*(style===1?.057:.143);
 const q=.5+.5*cos(u+.34*sin(u)+.17*sin(u*1.7));
 let v=.46+.69*pow(q,.57)+.08*sin(u*.64)+.06*sin(y*.03+x*.012);
 if(f===1)v*=.75;
 if(f===3)v*=.64;
 const base=x>140?b:a,light=f===2?70*pow(q,6):9*q;
 for(let i=0;i<3;i++)im.data[n++]=base[i]*v+light*(1-.09*i);im.data[n++]=255
 }}
 g.putImageData(im,0,0);g.fillStyle=g.createPattern(texture,'repeat');g.globalAlpha=f===1?.21:f===2?.036:.1;g.fillRect(0,0,t.width,t.height);
 return 'url('+t.toDataURL('image/jpeg',.91)+')'
}
function redraw(){if(!dirty){dirty=true;requestAnimationFrame(()=>{dirty=false;draw()})}}
function resize(){
 const r=can.getBoundingClientRect(),sf=Math.min(devicePixelRatio||1.5,2.5,1400/Math.max(r.width,r.height));
 if(!r.width||!r.height)return;
 can.width=Math.round(r.width*sf);can.height=Math.round(r.height*sf);draw()
}
function draw(exporting=false){
 const g=ctx,W=can.width,H=can.height;if(W<2||H<2)return;
 const img=photo||room;
 let w=W,h=H,l=0,t=0;
 if(spin){
 const bg=g.createRadialGradient(.52*W,.45*H,0,W/2,H/2,Math.max(W,H)*.72);
 bg.addColorStop(0,'#fffef8');bg.addColorStop(1,'#dbd0c3');g.fillStyle=bg;g.fillRect(0,0,W,H)
 }else{
 g.fillStyle=photo?'#302a24':'#e2d6c9';g.fillRect(0,0,W,H);
 if(photo || full){
 const ratio=img.naturalWidth/img.naturalHeight||.8;
 w=Math.min(W,(H-(editing?H*.27:0))*ratio);h=w/ratio;l=(W-w)/2;t=(H-h)/2;
 if(!photo && img.naturalWidth){g.save();g.filter='blur(20px)';g.drawImage(img,-40,-40,W+80,H+80);g.restore()}
 }
 if(!photo&&!full){h=H- Math.max(0,70-H*.14)/1.3; t=H-h; if(t>0&&img.naturalWidth)g.drawImage(img,0,0,img.naturalWidth,2,0,0,W,t+1)}
 if(img.naturalWidth)g.drawImage(img,l,t,w,h);
 }
 let [x1,y1,x2,y2]=box.map((v,i)=>i%2?t+v*h:l+v*w);
 if(spin){let size=Math.min(.8*W,.72*H,Math.max(.43*H,H-134*W/can.clientWidth));x1=(W-size)/2;x2=W-x1;y1=(H-size*.98)/2-7*W/can.clientWidth;y2=y1+size*.98}
 let cw=x2-x1,ch=y2-y1,CX=(x1+x2)/2,CY=(y1+y2)/2;
 if(editing)Object.assign($('bounds').style,{left:x1/W*100+'%',top:y1/H*100+'%',width:cw/W*100+'%',height:ch/H*100+'%'});
 g.save();if(compare&&!exporting){let k=$('part').value*W/100;g.beginPath();g.rect(k,0,W-k,H);g.clip()}
 const a=spin?angle:0,cs=cos(a),sn=sin(a),dist=cw*2.3;
 function project(u,v,z){
 const x=(u-.5)*cw,dep=z*cw,scale=dist/(dist-x*sn-dep*cs);
 return [CX+(x*cs-dep*sn)*scale,CY+(v-.5)*ch*scale]
 }
 function shadow(x,y,rx,ry,strength){
 g.save();g.translate(x,y);g.scale(rx,ry);let gradient=g.createRadialGradient(0,0,.1,0,0,1);
 gradient.addColorStop(0,'rgba(32,15,6,'+strength+')');gradient.addColorStop(1,'rgba(32,15,6,0)');g.fillStyle=gradient;g.fillRect(-1,-1,2,2);g.restore()
 }
 const open=s.opening/100,span=.504-open*.395,mat=material(s.model),fab=s.fabric||(s.model===5?1:0);
 shadow(CX,y2+.016*ch,cw*.61,ch*(spin?.048:.034),spin?.23:.34);
 if(!spin){
 for(const side of [0,1]){
 const x=x1+cw*(side?1-span/2:span/2);
 shadow(x,y2+.008*ch,cw*span*.77,ch*.022,.65);
 shadow(x, CY,cw*span*.92,ch*.91,.45)
 }}
 if(s.rail!==1){
 let p=project(-.018,0,.011),q=project(1.018,0,.011),r=Math.max(1,cw*.005);
 const col=s.rail===0?['#54473a','#c9b393','#514432']:['#76441e','#ffd293','#724625'];
 g.lineCap='round';
 for(let i=0;i<3;i++){g.beginPath();g.moveTo(p[0],p[1]+(i-1)*r*.72);g.lineTo(q[0],q[1]+(i-1)*r*.72);g.lineWidth=r*1.25;g.strokeStyle=col[i];g.stroke()}
 }
 function cloth(side){
 const sheer=side===-1;if(sheer&&s.sheer===3)return;
 const folds=sheer?22:[7,7,6,8,7,7,6,8,7,8,7,7][s.model],
 width=sheer?.97:span, N=Math.max(105,Math.ceil(width*cw)),rows=sheer?4:9;
 let prev;
 const seed=side===1?12:2;
 let hue=s.sheer===1?[252,231,197]:[255,251,244];
 if(sheer)g.globalAlpha=[.64,.73,.42][s.sheer];
 for(let i=0;i<=N;i++){
 const u=i/N,F=u*folds,phase=F*2*PI+.5*sin(3.03*F+seed)+.29*sin(1.52*F)+.32;
 const z=.5+.5*cos(phase),q=pow(.5+.5*cos(phase+.45*sin(phase)+.59*(side===1?-1:1)+a*.5),.56);
 let p=[];
 for(let j=0;j<=rows;j++){
 const v=j/rows,swag=s.model===8&&!sheer?.27*open*sin(v*PI)*u:0;
 const wave=.014*sin(phase+v*2.6+seed)*v+.023*sin(F*2.1+v*3.4)*v;
 const dx=sheer?.015+u*width:(u-swag+wave)*width*(.986+.043*v*v)-.004*v;
 const dy=(sheer?.008:.001)+v*(sheer?.975:.995)+.01*(z-.5)*(.3+v)+.004*sin(F*1.9+seed)*v;
 p.push(project(side===1?1-dx:dx,dy,sheer?-.006+.009*z:.018+z*.034+.004*sin(F+v)))
 }
 if(i>0){
 let color=mat[(s.model===10?u>.915:s.model===11?side===1:u>.71)?1:0];
 let scale=.425+.745*q+.042*sin(F*2.3+seed)+.045*sin(F*.7)+.06*(u-.5);
 if(fab===1)scale=scale*.95-.05;
 if(fab===3)scale=.14+.77*scale;
 const shine=fab===2?pow(q,7)*43:fab===1?pow(q,4)*14:q*6;
 let grad=g.createLinearGradient(p[0][0],p[0][1],p[rows][0],p[rows][1]);
 for(const [v,k] of [[0,.76],[.045,.92],[.29,.99],[.71,1.045],[.94,.92],[1,.73]]){
 const lit=side===1?.94:1.04;
 grad.addColorStop(v,sheer?shade(hue,(.83+.22*q)*(.72+.28*k)):shade(color,scale*k*lit+.048*sin(v*6+F*1.3)+.14*pow(Math.max(0,cos(v*4-u*.9-2.1)),5)*(side===0?1:.32),shine*k))
 }
 g.strokeStyle=grad;g.lineWidth=Math.max(1.3,Math.abs(p[rows][0]-prev[rows][0])+.85);
 g.beginPath();for(let j=0;j<=rows;j++)g.lineTo(p[j][0],p[j][1]);g.stroke();
 }
 prev=p
 }
 g.globalAlpha=1;
 if(!sheer){
 const left=side===0?0:1-width;
 g.save();g.beginPath();
 for(let [u,v] of [[left,.01],[left+width,.01],[left+width,.99],[left,.99]])g.lineTo(...project(u,v,.038));
 g.closePath();g.clip();g.globalAlpha=fab===1?.13:fab===2?.025:.075;g.fillStyle=grain||=g.createPattern(texture,'repeat');g.fillRect(0,0,W,H);
 if(s.model===7){g.globalAlpha=.45;g.fillStyle='#fff';for(let i=0;i<15;i++)for(let j=0;j<27;j++){let [x,y]=project(left+(i+.5)*width/15,(j+.5)/27,.04);g.beginPath();g.arc(x,y,cw*.0023,0,7);g.fill()}}
 g.restore()
 }}
 g.lineCap='butt';cloth(-1);cloth(a>0?0:1);cloth(a>0?1:0);
 g.restore();
 if(s.light!==1){
 g.save();g.fillStyle=['#ffdd9160','transparent','#d16f316e','#101934aa'][s.light];g.globalCompositeOperation='multiply';g.fillRect(l,t,w,h);g.restore();
 const glow=g.createRadialGradient(l+w*(s.light===0?.12:.92),t+h*.4,0,CX,CY,w*.78);glow.addColorStop(0,['#fff0c052','','#ffb45155','#e9bb844a'][s.light]);glow.addColorStop(1,'#ffb66000');g.fillStyle=glow;g.fillRect(l,t,w,h)
 }
}
new ResizeObserver(resize).observe(can);room.onload=redraw;room.src='room.webp';
