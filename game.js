function makeWorld(canvas){
const gl=canvas.getContext('webgl',{alpha:true,antialias:true}),ctx=gl?null:canvas.getContext('2d')
const {sin,cos,PI}=Math,sub=(a,b)=>a.map((n,i)=>n-b[i]),unit=v=>v.map(x=>x/(Math.hypot(...v)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(v,a)=>v[0]*a[0]+v[1]*a[1]+v[2]*a[2]
let eye,R,U,D,W,H,zoom,tri=[],t=0,program,queue=[]
const locations={},uniform=k=>locations[k]||(locations[k]=gl.getUniformLocation(program,k))
if(gl){
 program=gl.createProgram()
 function attach(type,src){let o=gl.createShader(type);gl.shaderSource(o,src);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));gl.attachShader(program,o)}
 attach(gl.VERTEX_SHADER,`attribute vec3 pos,col; uniform vec3 eye,right,up,dir,off;uniform float ratio,zf;uniform mat3 turn;varying vec3 C,P;
 void main(){P=turn*pos+off;vec3 v=P-eye;float z=dot(v,dir);gl_Position=vec4(dot(v,right)*zf/ratio,dot(v,up)*zf,z*1.0005-.16,z);C=col;}`)
 attach(gl.FRAGMENT_SHADER,`precision highp float;varying vec3 C,P;uniform vec3 eye;uniform float sec;
 void main(){vec3 c=C;if(c.r<0.0){vec2 uv=P.xz;float w=sin(uv.y*9.0+sin(uv.x*.83+sec+uv.y*.27)*2.2+sec*1.6)*sin(uv.x*2.0+uv.y*.93-sec*1.3);
 w+=.17*sin(uv.x*4.+uv.y*1.42-sec*2.);
 
 c=mix(vec3(.08,.70,.68),vec3(.035,.32,.48),smoothstep(12.0,39.0,length(uv)));
 c+=vec3(.17,.20,.17)*smoothstep(.88,1.19,w)+vec3(.19,.13,.06)*max(0.,cos(uv.y*.29+uv.x*.3))*max(0.,w);}
 if(C.r>=0.){float win=step(.46,C.b)*step(C.r+.075,C.b)*step(1.,P.y);float line=step(.972,fract((P.x+P.z)*3.65));c=mix(c,c*.59,win*line);c*=.82+.18*smoothstep(.4,2.8,P.y);}
 gl_FragColor=vec4(mix(c,vec3(.99,.78,.61),smoothstep(38.,135.,length(eye-P))*.93),1.);}`)
 gl.linkProgram(program);gl.useProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('GL link')
 gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0)
}
function face(a,b,c,color,d){
 let n=unit(cross(sub(b,a),sub(c,a))),f=.69+.37*Math.abs(n[1])+.17*n[0]-.085*n[2]
 let k=parseInt(color,16),v=color==='sea'?[-1,0,0]:[k>>16,k>>8&255,k&255].map(x=>Math.min(1,x*f/255))
 for(let p of d?[a,b,c,a,c,d]:[a,b,c])tri.push(...p,...v)
}
function box(x,y,z,w,h,l,col,roof=col){
 let a=x-w/2,b=x+w/2,c=z-l/2,d=z+l/2,e=y+h
 let p=[[a,y,c],[b,y,c],[b,y,d],[a,y,d],[a,e,c],[b,e,c],[b,e,d],[a,e,d]]
 for(let i=0;i<4;i++){let j=(i+1)%4;face(p[i],p[j],p[j+4],col,p[i+4])}
 face(p[4],p[7],p[6],roof,p[5]);face(p[0],p[1],p[2],col,p[3])
}
function cone(x,y,z,r,u,h,col,k=9,sz=1){
 for(let i=0;i<k;i++){
 let a=2*PI*i/k,b=2*PI*(i+1)/k,p=(angle,r,h)=>[x+cos(angle)*r,y+h,z+sin(angle)*r*sz]
 face(p(a,r,0),p(a,u,h),p(b,u,h),col,p(b,r,0));face([x,y+h,z],p(b,u,h),p(a,u,h),col)
 }
}
function mesh(build){
 tri=[];build();let arr=new Float32Array(tri),vbo
 if(gl){vbo=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW)}
 return {vbo,arr}
}
function project(p){let v=sub(p,eye),z=dot(v,D);return [W*.5+H*.5*zoom*dot(v,R)/z,H*.5-H*.5*zoom*dot(v,U)/z,z]}
function camera(from,to,zf){
 W=canvas.clientWidth;H=canvas.clientHeight;zoom=zf
 let scale=gl?Math.min(devicePixelRatio,1.8):1
 if(canvas.width!==Math.round(W*scale)||canvas.height!==Math.round(H*scale)){canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale)}
 eye=from;D=unit(sub(to,eye));R=unit(cross(D,[0,1,0]));U=cross(R,D)
 if(gl){
 gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 for(let [k,v] of Object.entries({eye,right:R,up:U,dir:D}))gl.uniform3fv(uniform(k),v)
 for(let [k,v] of Object.entries({ratio:W/H,zf,sec:t}))gl.uniform1f(uniform(k),v)
 }else{ctx.clearRect(0,0,W,H);queue=[]}
}
function draw(m,x=0,y=0,z=0,angle=0,roll=0,size=1){
 let c=cos(angle),s=sin(angle),a=cos(roll),b=sin(roll)
 let mat=[c*a,b,-s*a,-c*b,a,s*b,s,0,c].map(n=>n*size)
 if(gl){
 gl.uniform3f(uniform('off'),x,y,z);gl.uniformMatrix3fv(uniform('turn'),false,mat)
 gl.bindBuffer(gl.ARRAY_BUFFER,m.vbo)
 for(let [k,o] of [['pos',0],['col',12]]){let j=gl.getAttribLocation(program,k);gl.enableVertexAttribArray(j);gl.vertexAttribPointer(j,3,gl.FLOAT,false,24,o)}
 gl.drawArrays(gl.TRIANGLES,0,m.arr.length/6)
 }else{
 let v=m.arr
 for(let i=0;i<v.length;i+=18){
 let p=[]
 for(let j=i;j<i+18;j+=6)p.push(project([x+v[j]*mat[0]+v[j+1]*mat[3]+v[j+2]*mat[6],y+v[j]*mat[1]+v[j+1]*mat[4],z+v[j]*mat[2]+v[j+1]*mat[5]+v[j+2]*mat[8]]))
 if(p.some(a=>a[2]<.1)||p.every(a=>a[0]<0)||p.every(a=>a[0]>W))continue
 queue.push([p.reduce((n,a)=>n+a[2],0),p,'rgb('+[3,4,5].map(j=>Math.round(255*v[i+j])).join(',')+')'])
 }
 }
}
function flush(){if(gl)return;queue.sort((a,b)=>b[0]-a[0]);for(let [,p,c] of queue){ctx.fillStyle=ctx.strokeStyle=c;ctx.beginPath();ctx.moveTo(...p[0]);ctx.lineTo(...p[1]);ctx.lineTo(...p[2]);ctx.closePath();ctx.fill();ctx.lineWidth=.45;ctx.stroke()}}

const cream='ffedca',gold='f3b759',seaGlass='2896aa',roof='f36d49',deep='124565',mint='4fbfa4',road='48586c',white='fff9e9',green='32986e'
const water=mesh(()=>face([-200,0,-200],[-200,0,200],[200,0,200],'sea',[200,0,-200]))
function tree(x,z,h=1.3){
 cone(x,.55,z,.085,.05,h,'b67645',6)
 for(let j=0;j<7;j++){
 let a=j*2*PI/7,c=cos(a),v=sin(a),w=h*.16,b=h+.55
 let p=[x+c*h*.54,b-.13,z+v*h*.54],q=[x+c*w-v*w,b+.18,z+v*w+c*w],r=[x+c*w+v*w,b+.18,z+v*w-c*w]
 face([x,b,z],q,p,j%2?'35ae73':'469552',r)
 }
}
function tower(x,z,w,h,c){
 face([x-w*.5,.568,z-w*.5],[x-w*.5-h*.21,.568,z-w*.5+h*.23],[x+w*.5-h*.21,.568,z+w*.5+h*.23],'508b79',[x+w*.5,.568,z+w*.5])
 box(x,.55,z,w,h,w,c,white)
 let step=gl?.54:1.15
 for(let j=1;j<h;j+=step)box(x,.48+j,z,w+.045,.105,w+.045,white)
 for(let a of [-1,1])for(let b of [-1,1])box(x+a*w*.46,.55,z+b*w*.46,.13,h,.13,cream)
 box(x,h+.55,z,.72*w,.35,.72*w,deep)
 if(h>6){box(x,h+.9,z,.45*w,.45,.45*w,gold);cone(x,h+1.3,z,.095,.012,1.5,white,6)}
}
function island(idx){
 let colors=[seaGlass,'c78955','427a89','256497','bc6959'],c=colors[idx]
 box(0,.01,0,20,.39,16,'996c49',cream);box(0,.4,0,19.5,.14,15.5,cream,['8ab998','d3ac64','6b9b74','7fb7ae','e7bd80'][idx])
 for(let z of [-2.8,3.1]){box(0,.55,z,19.6,.035,1.22,road);for(let i=-9;i<=9;i++)box(i,.595,z,.44,.01,.045,white)}
 for(let x of [-3.4,3.4]){box(x,.551,0,1.1,.04,15.5,road);for(let i=-7;i<=7;i++)box(x,.6,i,.04,.015,.4,white)}
 for(let i=0;i<9;i++){let x=-8+i*2;let h=2+noise(i+idx*27)*4;tower(x,-6.15,1.48,h,i%2?c:'558bae')}
 tower(-1.1,-.9,2.1,7.5+idx*.35,c);tower(1.3,-.6,1.7,5.15,c)
 tower(-7.7,-.85,1.85,4.3,'638899');tower(-5.4,-.4,1.85,3,'265a76')
 // waterfront exchange
 box(0,.56,5.5,4.7,.32,2.85,'c5a782',cream)
 box(0,.88,5.2,4,1.58,1.85,deep)
 for(let i=-2;i<=2;i++)cone(i*.87,.86,6.43,.145,.115,1.75,white,8)
 box(0,2.58,5.5,4.6,.26,2.65,cream);face([-2.3,2.84,6.83],[0,3.76,6.83],[2.3,2.84,6.83],gold)
 cone(0,2.85,5.35,1,.83,.46,gold,14);cone(0,3.31,5.35,.83,0,.53,gold,14)
 // bazaar
 for(let i=0;i<3;i++)for(let j=0;j<2;j++){
 let x=-8.55+i*1.71,z=4.8+j*1.69
 box(x,.54,z,1.48,1,1.34,cream)
 for(let n=0;n<5;n++)box(x+(n-2)*.3,1.54,z+.25,.3,.16,1.8,n%2?white:[roof,mint,gold][i])
 box(x,.55,z+.68,.85,.78,.06,deep)
 }
 // residences
 for(let i=0;i<2;i++)for(let j=0;j<2;j++){
 let x=5.3+i*2.67,z=-1.15+j*2.28
 box(x,.54,z,2,1.3,1.7,white);box(x,1,z+.86,1.62,.54,.06,seaGlass)
 cone(x,1.84,z,1.63,0,.85,roof,4)
 }
 // runway and terminal on a separate spit
 box(0,.02,-11,25,.39,3.8,cream,road)
 for(let i=-11;i<12;i++){box(i,.42,-11,.6,.025,.08,white);for(let j of [-1,1])box(i,.42,-11+j*1.45,.12,.09,.12,gold)}
 box(0,.15,-8.5,3,.29,2,deep,road)
 cone(8,.42,-12,.36,.28,2.9,cream);cone(8,3.3,-12,.65,.82,.64,deep);cone(8,3.94,-12,.88,.45,.22,cream)
 // port
 for(let x of [5.5,8.45]){box(x,.05,7.5,1.65,.55,6,'705451','d4a46c');box(x,.6,5.5,.3,2.95,.4,gold);box(x,3.55,6.7,.33,.28,4.4,gold);box(x,2.8,8.6,.03,.8,.03,deep)}
 for(let j=0;j<6;j++)box(4.65+j*.82,.56,4.24,.76,.68,1.32,[roof,deep,gold][j%3])
 for(let i=0;i<10;i++)tree(-8.8+i*1.94,2.05,1+noise(i+idx)*.78)
 for(let x of [-9.35,-3.9,3.9,9.4])tree(x,7.24,1.6)
 for(let j=0;j<15;j++){let x=(j-7)*6;let h=6+noise(j+idx)*12;cone(x,-.1,-38-noise(j)*16,10,0,h,['567688','a05642','528575','526d94','bf7443'][idx],7);if(idx===2)cone(x,h*.69-.1,-38-noise(j)*16,3.13,0,h*.31,white,7)}
}
const ship=mesh(()=>{
 box(0,.04,0,1.72,.62,4.85,deep,cream);box(0,.16,0,1.77,.12,4.94,roof)
 for(let d of [-1,1])face([d*.86,.09,-2.43],[0,.2,-3.64],[0,.83,-3.65],deep,[d*.86,.66,-2.43])
 face([-.86,.66,-2.43],[0,.83,-3.65],[.86,.66,-2.43],cream)
 box(0,.66,1.61,1.54,1.13,1.12,white);box(0,1.48,1.64,1.65,.22,1.2,deep)
 box(0,1.79,1.56,1.72,.1,1.3,gold);cone(0,1.89,1.62,.062,.03,.86,white,6)
 for(let i=-1;i<=1;i++)for(let j=0;j<3;j++)for(let k=0;k<(j===0?1:2);k++)box(i*.51,.67+.43*k,j*1.02-1.79,.48,.41,.98,[roof,mint,gold,'346aa0'][i+j+k+1])
})
const shadow=mesh(()=>{box(0,0,0,.72,.004,5.45,"253648");box(0,0,0,5.75,.003,.75,"253648")})
const car=mesh(()=>{box(0,0,0,.36,.19,.7,roof);box(0,.19,.025,.32,.14,.38,deep,cream)})
function aircraft(idx){
 const c=[mint,roof,gold,'455890'][idx],w=[.44,.43,.33,.31][idx],len=[1,1.15,.91,1.17][idx]
 let prev
 for(let [z,r] of [[-3,.025],[-2.72,.63],[-2.25,1],[1.7,1],[2.77,.25],[3,.015]]){
 let ring=Array.from({length:16},(_,j)=>[cos(j*PI/8)*r*w,sin(j*PI/8)*r*w,z*len])
 if(prev)for(let j=0;j<16;j++){let k=(j+1)%16;face(prev[j],ring[j],ring[k],z===-2.25&&j>=1&&j<=6?deep:j===0||j===7?c:white,prev[k])}
 prev=ring
 }
 for(let d of [-1,1]){
 let tip=d*(idx===3?2.3:3.2),back=idx===3?1.72:1.12
 face([0,0,-1.05],[tip,.13,back],[tip,.17,back+.47],white,[0,0,.84])
 face([tip,.13,back],[tip,.51,back+.16],[tip,.17,back+.47],c)
 face([0,.06,1.67],[1.16*d,.18,2.53],[1.1*d,.18,2.8],cream,[0,.1,2.62])
 for(let j=0;j<11;j++)box(d*w,.069,-1.75+j*.31,.04,.105,.14,deep)
 box(d*1.12,-.21,-.11,.38,.34,1.14,c);box(d*1.12,-.21,-.71,.33,.29,.05,deep)
 }
 face([0,.1,1.52],[0,1.39,2.54],[0,1.35,2.96],c,[0,.07,2.83])
 face([.01,.7,2.08],[.01,.79,2.18],[.01,.8,2.88],cream,[.01,.69,2.88])
}
const planes=[0,1,2,3].map(i=>mesh(()=>aircraft(i)))
const cloud=mesh(()=>{for(let j=-1;j<=1;j++){let h=j?1:1.8;cone(j*1.45,0,0,1.55,.94,h,white,8);cone(j*1.45,-.55,0,.8,1.55,.55,'dfedf6',8)}})
let city,cityIndex=-1
function drawCity(idx,z=0){
 if(idx!==cityIndex){if(city&&gl)gl.deleteBuffer(city.vbo);city=mesh(()=>island(idx));cityIndex=idx}
 if(mode==="flight")draw(city,-11,0,z,-PI/2);else draw(city,0,0,z)
}

let spin=.42,drag=0,scale=1,active=false,mode='intro',start=0,frameId,last=0,flight=null,tripDuration=10
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,x)=>a+(b-a)*x
let touch=null
canvas.onpointerdown=e=>{touch=[e.clientX,e.clientY,spin,scale];canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(touch&&mode!=='flight'){spin=touch[2]-(e.clientX-touch[0])*.009;scale=clamp(touch[3]+(e.clientY-touch[1])*.002,.73,1.35)}}
canvas.onpointerup=canvas.onpointercancel=()=>touch=null
function tick(now){
 if(!active)return
 frameId=requestAnimationFrame(tick)
 if(now-last<(gl?30:65)||document.hidden)return
 last=now;t=now/1000
 let elapsed=(now-start)/1000
 let p=mode==='flight'?clamp(elapsed/tripDuration):0
 if(mode==='flight'&&p>=1){endFlight();return}
 let h=canvas.clientHeight,w=canvas.clientWidth,aspect=w/h
 let id=s.c
 if(mode==='flight'){
 let altitude=1.07+smooth((p-.07)/.39)*(1-smooth((p-.64)/.30))*19
 let travel=p*82-11,xx=sin(p*PI)**2*3
 let a=sin(p*PI*2)*.65+.21
 camera([xx+sin(a)*10,altitude+3.15+2*sin(p*PI),-travel+cos(a)*10],[xx,altitude+.12,-travel-.85],Math.min(1.65,aspect*2.27))
 if(gl)draw(water)
 let source=p<.5
 if(source)drawCity(flight.from,0);else drawCity(s.c,-82)
 for(let j=0;j<12;j++)draw(cloud,(j%2===0?-1:1)*(6+noise(j)*10),8+noise(j+8)*8,-j*6,0,0,1.1+noise(j))
 if(altitude<2.1)draw(shadow,xx,.451,-travel)
 draw(planes[flight.type],xx,altitude,-travel,0,-.33*sin(p*PI*2)*sin(p*PI))
 let pct=document.getElementById('flightMeter');if(pct){pct.style.width=p*100+'%';document.getElementById('flightStage').textContent=p<.12?'على المدرج':p<.32?'صعود':p<.67?'فوق البحر':p<.92?'الاقتراب':'الهبوط'}
 }else{
 let intro=mode==='intro',a=spin+(intro?.26*sin(elapsed*.29):.018*sin(t*.4))
 let ease=smooth(elapsed/2.4)
 let distance=intro?mix(34,24,ease):27,high=intro?mix(13,7.6,ease):26
 let focus=intro?3.6:0,aim=intro?3.15:1.2
 camera([sin(a)*distance,high,cos(a)*distance+focus],[0,aim,focus],Math.min(intro?1.54:1.85,aspect*(intro?2.48:2.72))*scale)
 if(gl)draw(water)
 drawCity(id)
 for(let j=0;j<5;j++)draw(car,((t*(1.6+j*.17)+j*5)%19)-9.5,.62,j%2?-2.6:3.36,PI*.5,0,.96)
 draw(ship,6.95,.04+.04*sin(t*1.22),8,PI,0,.72)
 draw(ship,10-((t*.62)%20),.035+.05*sin(t*1.5),12.4,PI/2,.024*sin(t*1.3),1.06)
 draw(planes[1],((t*1.55)%44)-22,10.5,-6,-PI/2,.14,.65)
 if(!intro)for(let [k,p] of Object.entries({jobs:[-6.6,4,-1],fly:[5,.7,-11],market:[-7,1.6,5.45],money:[0,3.5,5.3],port:[7.5,2,8],homes:[6.1,2.7,-1.6]})){
 let el=document.getElementById('pin'+k)
 if(!el)continue
 let [x,y]=project(p)
 el.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`
 el.hidden=!(x>5&&x<w-5&&y>60&&y<h-96);el.style.opacity=1
 }
 }
 flush()
}
function play(kind,data=null){
 mode=kind;flight=data;tripDuration=data?[12,8,7,5][data.type]:1
 start=performance.now();active=true;cancelAnimationFrame(frameId);frameId=requestAnimationFrame(tick)
}
function stop(){active=false;cancelAnimationFrame(frameId)}
return {play,stop,renderer:gl?'WebGL':'CPU',home(){spin=.42;scale=1}}

}

const rows=[
'البقالة بنّ تمور حرير نحاس عطور لؤلؤ أرز سكر دقيق ملح شوفان برغل عدس حمص فاصوليا ذرة كينوا قمح شعير سميد',
'الفواكه تفاح برتقال موز عنب خوخ كيوي برقوق مشمش مانجو توت جوافة تين رمان أناناس ليمون بطيخ شمام كرز فراولة كمثرى',
'الخضار طماطم خيار بطاطس جزر كوسا باذنجان خس فلفل سبانخ بقدونس بصل ثوم ملفوف فجل لفت قرع بروكلي قرنبيط نعناع كرفس',
'المشروبات ماء قهوة شاي كركديه يانسون سحلب كاكاو زنجبيل قرفة متّة ليمونادة صودا لبن حليب موكا لاتيه إسبريسو كابتشينو تمرهندي قمرالدين',
'البهارات هيل زعفران كركم كمون بابريكا كزبرة قرنفل سماق خردل حلبة شمر كراوية بهار زعتر كاري محلب ورق_غار مستكة فلفل_أسود حبة_البركة',
'المخبوزات خبز صامولي فطير كرواسون كعك معمول بسكويت كنافة بسبوسة بقلاوة كيك تورتة مافن دونات توست بيتزا قطايف بانكيك وافل بريوش',
'المقاولات أسمنت رمل حصى طوب رخام جرانيت زجاج حديد جبس سيراميك خشب بلاط دهان صلب عازل أسلاك مواسير خرسانة مسامير ألمنيوم',
'المعدات مطرقة منشار مثقاب مفك كمّاشة ميزان سلم رافعة مجرفة لوح_قص مولد خلاط_أسمنت مضخة ضاغط محرك صاروخ_قطع لحام منجلة بكرة مفتاح',
'التقنية هاتف حاسوب شاشة طابعة ماسح كاميرا عدسة سماعة راوتر فأرة لوحة_مفاتيح ساعة_ذكية جهاز_لوحي شاحن بطارية قرص_صلب ذاكرة معالج ميكروفون بروجكتور',
'الأزياء قميص بنطال معطف عباءة ثوب غترة عقال حذاء قبعة حزام جورب كنزة شال جاكيت وشاح بدلة فستان تنورة قفاز حقيبة',
'المفروشات سرير أريكة كرسي طاولة خزانة مكتب رف سجادة وسادة ستارة فراش مصباح مرآة مقعد مكتبة كومود دولاب شماعة مفرش بطانية',
'المجوهرات ذهب فضة بلاتين ياقوت زمرد ألماس عقيق فيروز مرجان أوبال كهرمان زبرجد لازورد كوارتز توباز جمشت جزع زفير يشم تنزانيت',
'الزيوت زيت_زيتون زيت_ذرة زيت_سمسم زيت_لوز زيت_خروع زيت_ورد زيت_أرغان زيت_صويا زيت_لافندر زيت_خردل زيت_جوز_الهند زيت_كتان زيت_نخيل زيت_نعناع زيت_صنوبر زيت_ليمون زيت_فول زيت_أفوكادو زيت_بذور_العنب زيت_دوار_الشمس',
'البحريات هامور شعور روبيان محار سردين تونة سلمون بلطي قاروص دنيس كابوريا حبار أخطبوط كنعد ناجل بوري مرجان_بحري ماكريل كركند بياض',
'النباتات ورد فل ياسمين نرجس بنفسج ريحان خزامى زنبق صبار نخيل أقحوان جوري خيزران غاردينيا أوركيد كافور سرو سدر سنط دوار_الشمس',
'الألبان زبدة سمن قشطة لبنة زبادي جبنة_بيضاء شيدر حلوم موزاريلا رومي فيتا بارميزان جبنة_كريمية حليب_مجفف مثلجات كريمة جبن_ماعز لبن_رائب جبن_قريش حليب_مكثف'
].map(x=>x.split(' '))
const professions=[
'محاسب مدقق أمين_خزنة محلل_مالي مستشار_ضرائب مدير_ميزانية مصرفي خبير_اكتواري مراقب_تكاليف مدير_استثمار',
'مبرمج مطور_ألعاب مهندس_شبكات مختبر_برامج مدير_تقني محلل_بيانات مصمم_واجهات مدير_قواعد_بيانات مهندس_سحابة فني_حاسوب',
'سائق مشرف_شحن أمين_مخزن مدير_أسطول مخطط_طرق مندوب_توصيل ربان بحار مفتش_بضائع وسيط_جمركي',
'طبيب ممرض صيدلي جراح طبيب_أسنان مسعف أخصائي_تغذية طبيب_عيون معالج_طبيعي فني_أشعة',
'معماري مقاول نجار حداد سباك كهربائي مساح مهندس_مدني فني_تكييف مدير_موقع',
'طيار مضيف مراقب_جوي مهندس_طيران فني_محركات مسؤول_حجوزات منسق_رحلات مفتش_سلامة مدير_مطار طيار_مروحية',
'طاه خباز نادل باريستا مدير_مطعم مدير_فندق مرشد_سياحي منظم_حفلات مسؤول_استقبال صانع_حلويات',
'مزارع نحال صياد بيطري مربي_إبل مدرب_هجن خبير_تربة بستاني مهندس_ري تاجر_أعلاف',
'صحفي كاتب مصور مخرج رسام مذيع مترجم منتج محرر مصمم_أزياء',
'محام معلم باحث مدير_موارد_بشرية مسوق بائع وكيل_عقاري مدير_مبيعات مستشار_أعمال مدير_تنفيذي'
].flatMap(x=>x.split(' ')).map(x=>x.replaceAll('_',' '))
const firms=['المنار','المرجان','روافد','السحاب','الجسر','المحيط','الريادة','الضياء','الواحة','السارية','الصفوة','النبراس'].flatMap(n=>['للمال','للتقنية','للنقل','للصحة','للبناء','للطيران','للضيافة','للزراعة','للإعلام','للخدمات'].map(t=>n+' '+t))
const sectors=['المال','التقنية','النقل','الصحة','البناء','الطيران','الضيافة','الزراعة','الإعلام','الخدمات']
const goods=rows.flatMap(row=>row.slice(1)).map(x=>x.replaceAll('_',' ')),base=goods.map((_,i)=>[60,55,115,155,205,300][i]||[55,35,27,33,92,47,98,210,310,125,175,480,95,78,62,40][Math.floor(i/20)]+i*37%53)
const skill=()=>s.ranks[s.role],sector=()=>Math.floor(s.role/10),boss=()=>firms[s.firm],wage=()=>round((208+s.role%10*12+Math.floor(s.firm/10)*8+s.c*9+skill()*54+level(sector()%3)*35)*((s.day-1)%7===3?1.25:1)*(s.mood<35?.8:1))
const camelTypes=['وضح','مجاهيم','شعل','صفر','حمر'],camelValue=()=>s.camel?1250+s.camel.beauty*39:0
'use strict'
const cities=['المرسى','واحة النخل','قمم السرو','ميناء اللؤلؤ','عين الشمس'],fav=[0,1,2,5,4],living=[55,42,68,92,75]
const homes=['شقة الكورنيش','مزرعة نخيل','نُزل السرو','مخازن الرصيف','برج الشمس'],cost=[2600,4800,8500,15500,32000],rents=[88,160,295,525,1150]
const cars=['بدون مركبة','دراجة توصيل','الفان الأزرق','شاحنة أطلس'],carCost=[0,850,3200,9500],cap=[6,10,22,46]
const careers=[['المالية','مساعد حسابات','محاسب','مراجع','مدير مالي'],['التقنية','دعم فني','مبرمج','مهندس نظم','مدير تقني'],['اللوجستيات','منسق شحن','مشرف','مدير أسطول','مدير عمليات']]
const projects=[['مطابقة فواتير','إعداد ميزانية','تقييم شركة'],['متجر رقمي','نظام حجوزات','منصة مدفوعات'],['جدول توريد','خطة مستودع','شبكة توزيع']]
const round=Math.round, sum=a=>a.reduce((x,y)=>x+y,0),F=x=>x.toLocaleString('en-US'),key='sikka.open.v2'
function fresh(){return {role:0,firm:0,ranks:professions.map(()=>0),boxes:[],camel:null,wins:0,lease:0,reg:0,pass:0,stays:cities.map(()=>0),bonds:[],v:2,day:1,cash:1400,bank:0,debt:0,c:0,e:100,mood:82,health:96,skills:[0,0,0],job:0,rep:0,car:0,wear:100,homes:[0,0,0,0,0],bag:base.map(()=>0),basis:base.map(()=>0),stock:[0,0,0],flags:{},contract:null,crew:0,boat:0,partner:false,child:false,visited:1,log:[],history:[],earned:[],sales:0,done:0,miles:0,policy:0,profit:0,shift:0}}
function migrate(a){
 let b=fresh()
 for(let k of ['day','cash','bank','debt','e','c'])b[k]=a[k]
 b.basis=b.bag.map(()=>0);b.skills[0]=a.x;b.car=a.car?2:0;b.homes.splice(0,3,...a.homes);b.bag.splice(0,3,...a.bag);b.visited|=1<<b.c
 b.flags={shift:!!a.job,meal:!!a.meal,fly:!!a.flight};return b
}
function valid(x){
 if(!x||x.role>99||x.firm>119||x.v!==2||x.day<1||x.c>4||x.job>2||x.car>3||x.crew>3||x.boat>2||Math.max(x.e,x.health,x.mood,x.wear)>100)return false
 let b=fresh(),nat=n=>Number.isSafeInteger(n)&&n>=0
 for(let k in b){
 if(typeof b[k]==='number'&&!(k==='profit'?Number.isSafeInteger(x[k]):nat(x[k])))return false
 if(Array.isArray(b[k])&&(!Array.isArray(x[k])||b[k].length&&(x[k].length!==b[k].length||!x[k].every(nat))))return false
 }
 let a=x.contract
 if(x.camel&&(!nat(x.camel.j)||x.camel.j>4||!nat(x.camel.beauty)||x.camel.beauty>100))return false
 if(!x.bonds.every(nat)||!x.boxes.every(t=>t&&nat(t.j)&&t.j<320&&nat(t.n))||typeof x.flags!=='object'||!x.ranks.every(v=>v<=12))return false
 return x.homes.every(n=>n<=2)&&x.flags&&x.log.every(t=>typeof t==='string')&&x.history.every(Number.isSafeInteger)&&(!a||[a.i,a.t,a.left,a.due,a.pay].every(nat)&&a.i<3&&a.t<3&&a.left>0)
}
let warning='',s=fresh()
function restore(){
 for(let k of [key,key+'.bak','sikka.open.v1'])try{
 let t=localStorage.getItem(k);if(!t)continue
 let x=JSON.parse(t);if(k==='sikka.open.v1')x=migrate(x)
 if(valid(x)){s=x;if(k!==key)warning=k==='sikka.open.v1'?'تم نقل تقدمك القديم':'استعدنا آخر نسخة سليمة';return}
 warning='الحفظ غير صالح'
 }catch{warning='تعذّر قراءة الحفظ'}
}
restore()
function save(){
 try{let old=localStorage.getItem(key);if(old){try{if(valid(JSON.parse(old)))localStorage.setItem(key+'.bak',old)}catch{}}
 localStorage.setItem(key,JSON.stringify(s));warning=''}catch{warning='الحفظ التلقائي متعذر • انسخ رمز التقدم من الإعدادات'}
}
function noise(n){let a=Math.sin(n*431.11+3.8)*1313;return a-Math.floor(a)}
function news(d=s.day){return ['هدوء تجاري','مهرجان العطور • الطلب +٣٥٪','ضباب • الطيران أغلى ٤٠','معرض توظيف • الرواتب +٢٥٪','موسم السياحة • الإيجارات +٣٠٪','وصول سفن • النحاس أرخص ٢٥٪','مزاد مجوهرات • اللؤلؤ +٣٠٪'][(d-1)%7]}
function price(i,c=s.c,d=s.day){
 let w=(d-1)%7
 return round(base[i]*(fav[c]===i||i>=6&&i%5===c?.67:fav[(c+4)%5]===i||i>=6&&i%5===(c+4)%5?1.35:i===3&&c===2?.73:1)*(.88+noise(d*31+c*7+i)*.24)*(w===1&&i===4?1.35:w===5&&i===3?.75:w===6&&i===5?1.3:1))
}
const sell=(i,c=s.c)=>Math.floor(price(i,c)*.91),quote=(i,d=s.day)=>round([90,160,280][i]*(1+.19*Math.sin(d/(i+2)+i)+noise(d*7+i)*.15)),capacity=()=>cap[s.car]+s.boat*25+(s.lease>=s.day?25:0),level=i=>[0,5,14,30].filter(n=>s.skills[i]>=n).length-1
const rent=()=>round(sum(s.homes.map((v,i)=>rents[i]*v))*((s.day-1)%7===4?1.3:1)),carValue=()=>round(carCost[s.car]*(.42+.003*s.wear)),propertyValue=i=>round(cost[i]*(s.homes[i]===2?1.5:s.homes[i])*(.85+.07*Math.sin(s.day/5+i)))
function wealth(){return s.cash+s.bank-s.debt+carValue()+sum(s.homes.map((_,i)=>propertyValue(i)))+sum(s.bag.map((n,i)=>n*sell(i)))+sum(s.stock.map((n,i)=>n*quote(i)))+s.boat*8400+camelValue()+s.bonds.length*1000+sum(s.boxes.map(b=>b.n*sell(b.j)))}
const bills=()=>living[s.c]-(s.stays[s.c]>=s.day?25:0)+(s.camel?30:0)+s.car*12+s.boat*85+s.crew*140+(s.partner?65:0)+(s.child?55:0),team=()=>s.crew*(175+Math.min(125,s.rep*4)),payday=()=>rent()+team()+(s.partner?110:0)+(s.day%7===0?Math.floor(s.bank*.008):0)
const goals=[
 ['أول راتب','أكمل وردية واحدة',()=>s.shift>0,150,'jobs'],
 ['خط تجاري','بع ٦ وحدات من السلع',()=>s.sales>=6,220,'market'],
 ['عميل راضٍ','سلّم مشروعًا حرًا',()=>s.done>0,300,'free'],
 ['مفتاح المدينة','امتلك أول عقار',()=>rent()>0,450,'homes'],
 ['رحّالة','زُر المدن الخمس',()=>s.visited===31,800,'fly'],
 ['مكتب مستقل','وظّف ٣ مساعدين',()=>s.crew===3,1000,'free'],
 ['ربّان','امتلك سفينة تجارية',()=>s.boat>0,1500,'port'],
 ['حياة متوازنة','أسّس أسرة وحافظ على سعادة ٨٥',()=>s.partner&&s.mood>=85,800,'life'],
 ['محفظة عقارية','امتلك عقارًا في كل مدينة',()=>s.homes.every(Boolean),3000,'homes'],
 ['الاستقلال المالي','ثروة ١٠٠ ألف دون ديون وصحة وسعادة ٧٠ على الأقل',()=>wealth()>=100000&&!s.debt&&s.health>=70&&s.mood>=70,5000,'money']]
function perform(a){
 if(a.lock||a.p>s.cash||a.e>s.e)throw Error('عملية غير متاحة')
 let prev=JSON.stringify(s),cash=s.cash,d=s.day,extra=''
 try{
 s.cash-=a.p;s.e-=a.e
 if(a.once)s.flags[a.once]=true
 extra=a.run()||''
 if(typeof extra!=='string')extra=''
 for(let k of ['health','mood','e','wear'])s[k]=Math.max(0,Math.min(100,s[k]))
 goals.forEach(([name,_,check,bonus],i)=>{if(!s.earned.includes(i)&&check()){s.earned.push(i);s.cash+=bonus;extra+=' ★ '+name+' +'+bonus}})
 if(!valid(s)||sum(s.bag)>capacity())throw Error('تعذّر إتمام العملية')
 let delta=s.cash-cash,msg=a.name+'  '+(delta>=0?'+':'')+F(delta)+' ر.س '+extra
 s.log.unshift('يوم '+d+' • '+msg);s.log=s.log.slice(0,60);save();return msg
 }catch(e){s=JSON.parse(prev);throw e}
}
function night(){
 let income=payday()+1080*s.bonds.filter(d=>d<=s.day+1).length,expense=bills(),notes=''
 if(s.bonds.includes(s.day+1))notes+="تحصيل سند • ";s.bonds=s.bonds.filter(d=>d>s.day+1);if(s.lease===s.day&&sum(s.bag)>capacity()-25){s.lease++;expense+=450;notes+="تمديد السفينة ٤٥٠ "}
 s.history.push(wealth());s.history=s.history.slice(-30)
 if(s.bonds.length>0&&s.bonds.includes(s.day+1))notes+='استحق سند ادخاري '
 if(s.contract&&s.contract.due===s.day){s.contract=null;s.rep=Math.max(0,s.rep-2);notes+='فات موعد التسليم • خسرت نقطتي سمعة '}
 if(s.day%6===0){let loss=s.policy>=s.day?0:160;expense+=loss;notes+=loss?'صيانة طارئة ١٦٠ ':'التأمين غطّى الصيانة '}
 s.cash+=income
 let paid=Math.min(s.cash,expense+Math.min(s.debt,210))
 s.cash-=paid;s.debt+=expense-paid
 s.health+=s.e<15?-6:2;s.mood+=(s.partner?2:0)+(s.child?2:0)-4
 s.e=Math.max(60,100-(s.health<45?20:0)-(s.mood<35?15:0))
 s.day++;s.flags={}
 return notes+'دخل '+income+' • مصروف '+expense+' • '+news()
}
function actions(){
 let list=[]
 function add(id,tab,name,info,btn,p,e,run,lock='',once='',icon=tab){
 lock=lock||(once&&s.flags[once]?'تم اليوم':p>s.cash?'ينقصك '+F(p-s.cash):e>s.e?'طاقة غير كافية':'')
 list.push({id,tab,name,info,btn,p,e,run,lock,once,icon})
 }
 let type=sector()%3, salary=wage()
 add('shift','jobs',professions[s.role]+' • '+boss(),'خبرة +١ • المستوى '+(skill()+1),'+'+salary,0,[42,50,38][type],()=>{s.cash+=salary;s.skills[type]++;s.shift++;s.mood-=4},'','shift')
 add('rank','jobs','تطوير '+professions[s.role],'زيادة أساسية ٥٤ لكل وردية • يحتفظ كل تخصص بمستواه','ترقية',240+skill()*125,12,()=>s.ranks[s.role]++,skill()>=12?'أقصى مستوى':s.shift<skill()*2?'تحتاج '+(skill()*2)+' ورديات':'','rank')
 professions.forEach((n,j)=>{
 let k=Math.floor(j/10)
 for(let b=0;b<12;b++){
 let f=b*10+k
 if(j===s.role&&s.firm===f)continue
 add('role'+j+'x'+f,'vacancies',n+' • '+firms[f],'خبرة مطلوبة '+(b*2)+' • بدل الشركة +'+b*8,'تعيين',0,6,()=>{s.role=j;s.firm=f;s.job=k%3},s.skills[k%3]<b*2?'خبرة '+b*2:s.flags.shift?'غدًا':'','apply')
 }
 })
 add('passport','docs','جواز دولي','مطلوب للطيران الخاص والنفاث • ٦٠ يومًا','إصدار',550,0,()=>s.pass=s.day+59,s.pass>=s.day?'ساري حتى '+s.pass:'')
 add('stay','docs','إقامة '+cities[s.c],'خصم ٢٥ من المعيشة هنا • ٣٠ يومًا','إصدار',350,0,()=>s.stays[s.c]=s.day+29,s.stays[s.c]>=s.day?'حتى '+s.stays[s.c]:'')
 add('reg','docs','سجل تجاري','يفتح المقاولات واستئجار السفن • ٣٠ يومًا','تسجيل',740,0,()=>s.reg=s.day+29,s.reg>=s.day?'حتى '+s.reg:'')
 add('bond','money','سند ادخاري','ادفع ١٠٠٠ واستلم ١٠٨٠ بعد ١٤ يومًا','اكتتاب',1000,0,()=>s.bonds.push(s.day+14),s.bonds.length>=8?'الحد ٨':'')
 if(!s.camel)camelTypes.forEach((n,j)=>add('camel'+j,'camels','ناقة • '+n,'الجمال '+(45+j*6)+' • إعاشة ٣٠ يوميًا','شراء',3300+j*265,0,()=>{s.camel={j,beauty:45+j*6}}))
 else{
 add('feed','camels','تدريب وعناية','الجمال +٦','رعاية',110,15,()=>s.camel.beauty=Math.min(100,s.camel.beauty+6),s.camel.beauty>=100?'مكتمل':'','feed')
 add('show','camels','مزاين '+cities[s.c],'المنافس بين ٥٥ و٩٩ • الجائزة ١٦٠٠ • كل ثالث يوم','منافسة',290,20,()=>{let rival=55+Math.floor(noise(s.day+41)*45);if(s.camel.beauty>rival){s.cash+=1600;s.wins++;return 'فزت • المنافس '+rival}return 'لم تفز • المنافس '+rival},s.day%3?'يوم '+(s.day+3-s.day%3):'','show')
 add('camelSale','camels','بيع الناقة','القيمة ترتفع بالعناية','+'+camelValue(),0,0,()=>{s.cash+=camelValue();s.camel=null})
 }
 ;['ترميم واجهة','تشطيب فيلا','إنشاء مستودع'].forEach((n,j)=>{
 let q=2+j*2,k=120+j*2
 add('build'+j,'build',n,'يلزم '+q+' '+goods[k]+' و'+q+' '+goods[k+1]+' • عمالة '+(150+200*j),'عائد '+[940,2050,3500][j],150+j*200,30,()=>{for(let h of [k,k+1]){s.basis[h]=round(s.basis[h]*(s.bag[h]-q)/s.bag[h]);s.bag[h]-=q}s.cash+=[940,2050,3500][j];s.rep++},s.reg<s.day?'سجل تجاري':Math.min(s.bag[k],s.bag[k+1])<q?'تنقص مواد':'','build')
 })
 let port=[0,3].includes(s.c),cargo=()=>{let j=Math.floor(noise(s.day*29+s.boat*31+s.boxes.length)*goods.length);s.boxes.push({j,n:8});return 'حاوية '+goods[j]}
 add('ship','port',s.boat?'سفينة الدانة':'سفينة الشروق','تأتي بحاوية مغلقة • سعة +٢٥ • تشغيل ٨٥ يوميًا','شراء',12000,0,()=>{s.boat++;return cargo()},s.boat>=2?'مكتمل':!port?'اذهب للميناء':'')
 add('lease','port','استئجار سفينة','سعة ٢٥ لمدة ٣ أيام • تمديد إجباري ٤٥٠ عند تجاوز السعة','استئجار',900,0,()=>s.lease=s.day+2,!port?'اذهب للميناء':s.reg<s.day?'سجل تجاري':s.lease>=s.day?'حتى '+s.lease:'')
 add('crate','port','مزاد حاوية مغلقة','٨ قطع مجهولة • تتغير يوميًا','شراء',1050,12,cargo,!port?'اذهب للميناء':!s.boat&&s.lease<s.day?'تحتاج سفينة':'','crate')
 s.boxes.forEach(({j,n},k)=>{
 let p=Math.floor(n*sell(j)*.86)
 add('open'+k,'port','حاوية '+goods[j]+' × '+n,'أضف البضاعة للسوق المحلي','تفريغ',0,0,()=>{s.bag[j]+=n;s.basis[j]+=p;s.boxes.splice(k,1)},sum(s.bag)+n>capacity()?'السعة':'')
 add('box'+k,'port','بيع الحاوية كاملة','عرض تاجر الميناء','+'+p,0,0,()=>{s.cash+=p;s.boxes.splice(k,1)})
 })

 if(s.contract){
 let a=s.contract
 add('work','free',projects[a.i][a.t],'باقي '+a.left+' جلسات • التسليم يوم '+a.due+' • '+a.pay+' ر.س','جلسة',0,26,()=>{s.skills[a.i]++;if(!--a.left){s.cash+=a.pay;s.rep+=2;s.done++;s.contract=null;return 'تم التسليم'}})
 }else careers.forEach(([name],j)=>{
 let t=Math.min(2,level(j)),left=t+2,pay=[350,730,1230][t]+Math.min(240,s.rep*12)+round(noise(s.day+j)*90)
 add('accept'+j,'free',projects[j][t],name+' • '+left+' جلسات × ٢٦ طاقة • حتى يوم '+(s.day+1)+' • التأخير يخصم ٢ سمعة','عقد '+pay,0,0,()=>{s.contract={i:j,t,left,pay,due:s.day+1}})
 })
 add('hire','free','توظيف مساعد','دخل يومي '+(175+Math.min(125,s.rep*4))+' • راتب ١٤٠ يوميًا','توظيف',1200,0,()=>s.crew++,s.crew>=3?'الفريق مكتمل':s.rep<4?'سمعة ٤':'')
 if(s.crew)add('fire','free','تقليص الفريق','الاستغناء عن مساعد','تسوية',150,0,()=>s.crew--)
 goods.forEach((g,j)=>{
 let n=s.bag[j],p=price(j),r=sell(j),max=Math.min(capacity()-sum(s.bag),Math.floor(s.cash/p),Math.max(0,(base[j]>250?4:12)-(s.flags["sold"+j]||0)))
 for(let q of new Set([1,Math.max(1,max)]))add('buy'+j+'x'+q,'market','شراء '+g+' × '+q,'سعر الوحدة '+p,'شراء '+q,q*p,0,()=>{s.bag[j]+=q;s.basis[j]+=p*q;s.flags["sold"+j]=(s.flags["sold"+j]||0)+q},q+sum(s.bag)>capacity()?'ممتلئ':q>max&&s.cash>=p?'نفد اليوم':'')
 if(n)add('sell'+j,'market','بيع '+g+' × '+n,'ربح الدفعة '+F(n*r-s.basis[j]),'بيع +'+F(n*r),0,0,()=>{s.profit+=n*r-s.basis[j];s.basis[j]=s.bag[j]=0;s.cash+=n*r;s.sales+=n})
 })
 cities.forEach((city,j)=>{
 if(j===s.c)return
 let gap=sum(s.bag.map((n,k)=>n*(sell(k,j)-sell(k)))),fare=100+Math.abs(s.c-j)*24+((s.day-1)%7===2?40:0)+Math.max(0,sum(s.bag)-10)*3-level(2)*12
 ;['عادية','سريعة','خاصة','نفاثة'].forEach((a,t)=>{
 let p=fare+[0,95,250,460][t]
 add('fly'+j+'x'+t,'fly',a+' إلى '+city,'فرق بيع الشحنة بعد التذكرة '+F(gap-p)+' • أميال +'+[1,2,5,8][t],a,p,[35,18,6,0][t],()=>{s.c=j;s.visited|=1<<j;s.miles+=[1,2,5,8][t];s.mood+=[-3,2,10,18][t]},t>=2&&s.pass<s.day?'يلزم جواز':'','fly')
 })
 })
 if(s.miles>=10)add('miles','fly','استبدال ١٠ أميال','مكافأة المسافر','+٣٠٠',0,0,()=>{s.miles-=10;s.cash+=300})
 homes.forEach((h,j)=>{
 let v=s.homes[j],p=cost[j],r=rents[j]
 if(!v)add('house'+j,'homes',h,cities[j]+' • إيجار '+r+' في اليوم','شراء',p,0,()=>s.homes[j]=1,s.c!==j?'سافر أولًا':'')
 else{
 if(v===1)add('upgrade'+j,'homes','تجديد '+h,'يرتفع الإيجار إلى '+2*r,'تطوير',p/2,0,()=>s.homes[j]=2)
 let sale=propertyValue(j)
 add('resell'+j,'homes',h,'دخل '+r*v+' يوميًا • سعر البيع متغير','بيع +'+F(sale),0,0,()=>{s.cash+=sale;s.homes[j]=0})
 }
 })
 cars.forEach((name,j)=>{
 if(j>s.car)add('car'+j,'cars',name,'حمولة '+cap[j]+' • تشغيل '+12*j+' يوميًا • بعد خصم مركبتك','شراء',carCost[j]-carValue(),0,()=>{s.car=j;s.wear=100})
 })
 if(s.car){
 let r=[0,130,255,470][s.car]+level(2)*30
 add('drive','cars','عقد توصيل','تآكل ١٥٪ • خبرة لوجستيات +١','+'+r,0,22,()=>{s.cash+=r;s.wear-=15;s.skills[2]++},s.wear<15?'تحتاج صيانة':'','drive')
 if(s.wear<100)add('fix','cars','صيانة شاملة','الحالة '+s.wear+'٪','إصلاح',round((100-s.wear)*s.car*1.2),0,()=>s.wear=100)
 add('sellcar','cars','بيع '+cars[s.car],'ستفقد سعة المركبة','+'+carValue(),0,0,()=>{s.cash+=carValue();s.car=0},sum(s.bag)>capacity()-cap[s.car]+6?'خفّض الحمولة':'')
 }
 for(let q of new Set([500,s.cash]))if(q)add('save'+q,'money','إيداع '+F(q),'عائد ٠٫٨٪ ليلة كل يوم سابع','إيداع',q,0,()=>s.bank+=q)
 if(s.bank)add('withdraw','money','سحب الرصيد','بدون رسوم','+'+F(s.bank),0,0,()=>{s.cash+=s.bank;s.bank=0})
 if(!s.debt)for(let q of [2000,6000])add('loan'+q,'money','تمويل '+F(q),'إجمالي السداد '+q*1.05+' • حتى ٢١٠ يوميًا','استلام',0,0,()=>{s.cash+=q;s.debt=q*1.05},q===6000&&s.rep<6?'سمعة ٦':'')
 else {let q=Math.min(s.cash,s.debt);add('pay','money','سداد مبكر','المتبقي '+F(s.debt),'سداد',q,0,()=>s.debt-=q,!q?'لا سيولة':'')}
 ;['بنك الساحل','تقنية الأفق','ملاحة الشرق'].forEach((name,j)=>{
 let n=s.stock[j],p=quote(j)
 add('stock'+j,'stocks',name,'تملك '+n+' • اليوم '+p+' • أمس '+quote(j,s.day-1),'شراء ٥',p*5,0,()=>s.stock[j]+=5)
 if(n)add('exit'+j,'stocks','بيع '+name,'عمولة ريال للوحدة','+'+F(n*(p-1)),0,0,()=>{s.cash+=n*(p-1);s.stock[j]=0})
 })
 add('meal','life','غداء على البحر','طاقة +٣٥ • صحة +٤','تناول',38,0,()=>{s.e+=35;s.health+=4},'','meal')
 add('clinic','life','زيارة الطبيب','استعادة الصحة بالكامل','علاج',190,0,()=>s.health=100,s.health===100?'صحتك ممتازة':'','clinic')
 add('park','life','نزهة في الحديقة','سعادة +٢٥ • صحة +٨','تنزّه',0,14,()=>{s.mood+=25;s.health+=8},'','park')
 add('insurance','life','تأمين الصيانة','يغطي الطوارئ ١٢ يومًا • تحدث كل ٦ أيام','اشتراك',230,0,()=>s.policy=s.day+11,s.policy>=s.day?'حتى '+s.policy:'')
 if(!s.partner)add('marry','life','تأسيس أسرة','مساهمة ١١٠ • نفقات ٦٥ • سعادة +٢ يوميًا','زواج',3500,0,()=>{s.partner=true;s.mood+=20},!rent()?'امتلك عقارًا':'')
 else if(!s.child)add('child','life','استقبال طفل','مصاريف ٥٥ • سعادة +٢ يوميًا','تجهيز',1500,0,()=>{s.child=true;s.mood+=20})
 add('sleep','today','إنهاء اليوم','دخل '+payday()+' • نفقات '+bills()+' • قسط '+Math.min(210,s.debt),'نوم',0,0,night)
 return list
}


const paths={
today:'M3 10 12 3 21 10V21H15V14H9V21H3Z',
jobs:'M3 7H21V20H3ZM8 7V4H16V7M3 11Q12 16 21 11M12 12V15',
free:'M4 4H20V16H4ZM2 20H22M9 9 7 11 9 13M15 9 17 11 15 13',
market:'M3 10 5 4H19L21 10Q19 15 15 11Q12 15 9 11Q5 15 3 10ZM5 13V21H19V13M10 21V16H14V21',
money:'M2 9 12 3 22 9ZM3 21H21M6 12V18M12 12V18M18 12V18',
fly:'M2 12 10 9 11 3Q12 0 13 3L14 9 22 12V15L14 13 13 18 16 21 12 20 8 21 11 18 10 13 2 15Z',
homes:'M4 21V3H15V21M15 10H21V21H2M8 7H11M8 11H11M8 15H11',
cars:'M3 17V12L6 6H18L21 12V17ZM3 12H21M6 17V20M18 17V20M6 15H8M16 15H18',
port:'M3 13 12 9 21 13 18 19 12 17 6 19ZM6 11V6H18V11M12 6V2M3 22Q7 19 12 21T21 21',
stocks:'M3 3V21H22M6 15 11 10 15 13 21 5H16M21 5V10',
life:'M12 21 4 13C-2 6 6 0 12 7C18 0 26 6 20 13Z',
docs:'M5 3H15L20 8V21H5ZM14 3V9H20M9 13H16M9 17H14',
camels:'M2 20 4 11Q6 2 10 10Q13 3 15 11L18 4H22V7H20L18 15H5M8 15V21M16 15V21',
build:'M4 21V5H20L17 2H4M2 8H22M9 8V21M18 8V14L16 16Q19 20 20 16',
social:'M3 4H21V17H10L4 21V17H3ZM7 10H8M12 10H13M17 10H18',
settings:'M4 6H20M4 12H20M4 18H20M8 4V8M16 10V14M10 16V20',
map:'M3 7 9 4 15 7 21 4V18L15 21 9 18 3 21ZM9 4V18M15 7V21',
goals:'M7 3H17V10Q17 16 12 16T7 10ZM12 16V21M8 21H16M7 6H3Q3 12 8 12M17 6H21Q21 12 16 12',
log:'M4 7V3M4 7H9M4 7A9 9 0 1 1 3 14M12 7V12L16 14',
crown:'M3 6 8 11 12 4 16 11 21 6 19 18H5ZM6 21H18'}
function icon(k){return flatIcon(k)}
function flatIcon(k){return `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]||paths.jobs}"/></svg>`}

function tileArt(i,atlas,label){
 const glyph = atlas>=16 ? 'jobs' : ['market','port','homes','money','build','docs'][atlas%6];
 return '<span role="img" aria-label="'+esc(label)+'" class="art" style="--tone:'+((atlas*19+i*5)%360)+'">'+flatIcon(glyph)+'<small>'+String(i+1).padStart(3,'0')+'</small></span>'
}
function product(i){return tileArt(i,Math.floor(i/20),goods[i])}
function portrait(i){return tileArt(i,16+Math.floor(i/20),professions[i])}



const $=id=>document.getElementById(id),esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const names={today:'يومي',jobs:'المهنة',free:'العمل الحر',market:'السوق',money:'البنك',map:'المدينة',homes:'العقارات',fly:'الطيران',cars:'المركبات',port:'الميناء',life:'الحياة',stocks:'البورصة',docs:'الوثائق',build:'المقاولات',camels:'الإبل والمزاين',goals:'الإنجازات',log:'السجل',settings:'الحفظ'}
const groups=[['today','goals','log','settings'],['jobs','free','build'],['market','port','camels'],['money','stocks','homes','docs'],['map','fly','cars','life']]
let page='today',cat=0,sec=0,firmIndex=0,dest=1,filter='',all=[],timer,active
function show(t){$('toast').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',3400)}
function go(k){navigate(k)}
function btn(id,label='',style='go'){
 let a=all.find(x=>x.id===id)
 if(!a)return ''
 return `<button class="${style}" ${a.lock?'disabled':''} onclick="ask('${id}')">${a.lock||label||a.btn+(a.p?' '+F(a.p):'')+(a.e?' · ⚡'+a.e:'')}</button>`
}
const card=a=>`<div class="line"><span class="symbol">${icon(a.icon)}</span><div><strong>${a.name}</strong><small>${a.info}</small></div>${btn(a.id)}</div>`
const tiles=keys=>`<div class="grid">${keys.map(k=>`<button class="tile" onclick="go('${k}')">${icon(k)}${names[k]}</button>`).join('')}</div>`
const stat=(t,v,color)=>`<div><small>${t} ${v}</small><div class="track"><div style="background:${color};width:${v}%"></div></div></div>`
const chips=(arr,idx,fn)=>`<div class="chips">${arr.map((x,i)=>`<button class="${i===idx?'sel':''}" onclick="${fn(i)}">${x}</button>`).join('')}</div>`
const panel=(title,detail)=>`<div class="panel"><strong>${title}</strong><small>${detail}</small></div>`
function graph(v){let m=Math.min(...v),r=Math.max(...v)-m||1;return `<svg class="graph" viewBox="0 0 300 60" preserveAspectRatio="none"><polyline points="${v.map((n,i)=>`${i*298/Math.max(1,v.length-1)},${54-48*(n-m)/r}`).join(' ')}" fill="none" stroke="#6be5c7" stroke-width="3"/></svg>`}
function modal(html){$('sheet').innerHTML=html;if(!$('sheet').open)$('sheet').showModal()}
function ask(id){
 active=all.find(a=>a.id===id)
 let a=active
 if(a.lock)return
 if(a.id.startsWith("fly")&&document.body)return ticket(a)
 modal(`<b>${names[page]}</b><h2>${a.name}</h2><p>${a.info}</p>${id==='sleep'?`<p>غدًا • ${news(s.day+1)}<br>الطاقة المنخفضة عند النوم تقلل الصحة. العجز يُضاف للدين.${s.contract?.due===s.day?'<br>سيفوت موعد العقد الحالي':''}${s.day%6===0&&s.policy<s.day?'<br>صيانة ١٦٠':''}</p>`:''}<div class="panel row"><span>الخصم ${F(a.p)} ر.س</span><span>⚡ ${a.e}</span></div><div class="wrap"><button class="go" onclick="commit()">تأكيد • ${a.btn}</button><button onclick="$('sheet').close()">رجوع</button></div>`)
}
function commit(){commit3()}
function suggest(){
 let best={net:-Infinity}
 for(let i=0;i<goods.length;i++){
 let a=all.filter(v=>!v.lock&&v.id.startsWith('buy'+i+'x')).pop()
 if(!a)continue
 let n=Number(a.id.split('x')[1])
 for(let j=0;j<cities.length;j++){
 let flight=all.find(v=>v.id==='fly'+j+'x0')
 if(!flight||flight.lock)continue
 let cost=flight.p+3*(Math.max(0,sum(s.bag)+n-10)-Math.max(0,sum(s.bag)-10))
 let net=n*sell(i,j)-a.p-cost
 if(net>best.net&&s.cash>=cost+a.p)best={i,n,j,cost,net,p:a.p}
 }
 }
 if(best.net<=0)return show('لا صفقة مربحة متاحة الآن. راجع الطاقة والحمولة والرحلات.')
 let {i,n,j,cost,net,p}=best
 modal('<div class="flex">'+product(i)+'<h3>'+goods[i]+' × '+n+'</h3></div><p>إلى '+cities[j]+' • تذكرة عادية '+cost+'<br>شراء '+p+' • بيع '+sell(i,j)*n+'</p><b>ربح تقديري '+net+' بعد التذكرة</b><small>لسعر اليوم وللدفعة الجديدة فقط. لا يشمل المعيشة.</small><div class="wrap"><button class="go" onclick="pickDeal('+i+','+j+')">عرض السلعة</button><button onclick="closeSheet()">رجوع</button></div>')
}
function closeSheet(){$('sheet').close()}
function pickDeal(i,j){closeSheet();filter=goods[i];dest=j;render();window.scrollTo(0,0)}
function pinned(i){return loads('star'+i)==='yes'}
function pinGood(i){
 keep('star'+i,pinned(i)?'no':'yes')
 $('items').innerHTML=marketList()
}
function spread(i){return Math.max(...cities.map((_,j)=>sell(i,j)))-price(i)}
function inspectGood(i){
 modal(`<div class="flex">${product(i)}<h2>${goods[i]}</h2></div>
 <p>شراء محلي ${F(price(i))} · معك ${s.bag[i]} وحدة</p>
 <b>أسعار البيع اليوم</b>
 ${cities.map((name,j)=>({name,j,v:sell(i,j)})).sort((a,b)=>b.v-a.v).map(({name,j,v})=>`<div class="row panel"><span>${name}${j===s.c?' • هنا':''}</span><strong>${F(v)}</strong><b dir="ltr" style="color:${v>=price(i)?'#70e4bb':'#ff9988'}">${v>=price(i)?'+':''}${v-price(i)}</b></div>`).join('')}
 <small>الفرق لكل وحدة قبل مصاريف السفر. قد يتغير السعر عند الوصول.</small>
 <div class="wrap">${all.filter(a=>a.id.startsWith('buy'+i+'x')||a.id==='sell'+i).map(a=>btn(a.id,a.btn,a.id.startsWith('sell')?'sleep':'go')).join('')}<button onclick="$('sheet').close()">رجوع</button></div>`)
}
function shopTile(i){
 let delta=spread(i)
 return `<article class="lot"><button onclick="inspectGood(${i})">${product(i)}<strong>${goods[i]}</strong><b>${F(price(i))} ر.س</b><small>${s.bag[i]?'المخزون '+s.bag[i]+' • ':''}${delta>0?'فرق +'+delta:'بيع '+sell(i)}</small></button><button class="starGood" aria-label="متابعة ${goods[i]}" aria-pressed="${pinned(i)}" onclick="pinGood(${i})">${pinned(i)?'★':'☆'}</button></article>`
}
function marketList(){
 let ids=goods.map((_,i)=>i).filter(i=>filter?goods[i].includes(filter):cat===16?s.bag[i]>0:Math.floor(i/20)===cat)
 let favorites=goods.map((_,i)=>i).filter(pinned)
 let rail=(title,arr)=>arr.length?`<h3>${title}</h3><section class="shelf">${arr.map(shopTile).join('')}</section>`:''
 return (!filter&&cat!==16?rail('تحت المتابعة',favorites)+rail('أكبر فروق الأسعار قبل السفر',ids.slice().sort((a,b)=>spread(b)-spread(a)).filter(i=>spread(i)>0).slice(0,5)):'')+
 `<h3>${filter?'نتائج البحث':cat===16?'حمولتي':rows[cat][0]} · ${ids.length}</h3><section class="stockGrid">${ids.map(shopTile).join('')}</section>`+(!ids.length?panel('لا توجد سلع','جرّب قسمًا آخر'):'')
}
function resetGame(){modal(`<h3>مسح تقدم اللعب الفردي؟</h3><div class="wrap"><button onclick="s=fresh();customer='';keep('name','');save();$('sheet').close();welcome()">مسح</button><button onclick="$('sheet').close()">إلغاء</button></div>`)}
function importSave(){try{let x=JSON.parse(decodeURIComponent(atob($('backup').value.trim())));if(!valid(x))throw Error();s=x;save();go('today')}catch{show('رمز غير صالح')}}


function render(){
 if(document.body&&stage!=="off")sceneUI("off")
 all=actions()
 let g=groups.find(arr=>arr.includes(page)),first=g[0],cards=k=>all.filter(a=>a.tab===k).map(card).join('')
 $('topbar').innerHTML=`<div class="brand">${icon('port')} سِكّة</div><div><b>${F(s.cash)} ر.س</b><small>${cities[s.c]} • يوم ${s.day}</small></div><button class="sleep" onclick="ask('sleep')">⚡ ${s.e} · نوم</button>`
 $('nav').innerHTML=groups.map(([k])=>`<button class="${k===first?'sel':''}" onclick="go('${k}')">${icon(k)}${names[k]}</button>`).join('')
 let html=warning?panel('تنبيه',warning):''
 if(page!=='today')html+=chips(g.map(k=>names[k]),g.indexOf(page),i=>`go('${g[i]}')`)
 if(page==='today'){
 let next=goals.findIndex((_,i)=>!s.earned.includes(i)),a=goals[next]
 html+=`<div class="hero"><div class="scene"></div><span class="badge">${cities[s.c]} • ${['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'][(s.day-1)%7]}</span><h1>${F(wealth())} <small style="display:inline">ر.س</small></h1><small>صافي الثروة</small><div class="row"><span class="badge">${professions[s.role]} • مستوى ${skill()+1}</span><span class="badge">${s.earned.length} / 10 ★</span></div></div>
 <div class="panel stats">${stat('الطاقة',s.e,'#ffce87')}${stat('الصحة',s.health,'#75e4c3')}${stat('السعادة',s.mood,'#bfabff')}</div>
 <p class="story">${news()}<small>الدخل الليلي ${payday()} • النفقات ${bills()} • القسط ${Math.min(210,s.debt)}</small></p>
 <div class="line"><div><b>${a?a[0]:'كل الإنجازات مكتملة'}</b><small>${a?a[1]+' • +'+a[3]:'واصل نمو ثروتك'}</small></div><button onclick="go('${a?a[4]:'goals'}')">متابعة</button></div>
 ${s.contract?panel('عقد نشط • '+projects[s.contract.i][s.contract.t],'التسليم يوم '+s.contract.due):''}
 <div class="wrap">${btn('shift')}<button onclick="go('life')">استراحة</button></div><h3>دليل المدينة</h3>${tiles(['jobs','market','fly','port','homes','money','free','camels','build','cars','life','docs','goals','log','settings'])}`
 }else if(page==='map')html+=`<div class="hero"><div class="scene"></div><h1>${cities[s.c]}</h1><span class="badge">المعيشة ${living[s.c]-(s.stays[s.c]>=s.day?25:0)} يوميًا</span></div>${tiles(Object.keys(names).filter(k=>k!=='map'))}`
 else if(page==='jobs'){
 html+=`<div class="panel flex">${portrait(s.role)}<div><strong>${professions[s.role]}</strong><small>${boss()} • مستوى ${skill()+1}</small><b>${wage()} ر.س للوردية</b></div></div>${cards('jobs')}<h3>دليل التوظيف • ١٠٠ مهنة و١٢٠ شركة</h3>${chips(sectors,sec,i=>`sec=${i};render()`)}<small>اختر الشركة • خبرة ${careers[sec%3][0]} ${s.skills[sec%3]}</small><select onchange="firmIndex=+this.value;render()">${firms.map((n,i)=>i%10===sec?`<option value="${Math.floor(i/10)}" ${Math.floor(i/10)===firmIndex?'selected':''}>${n} • خبرة ${Math.floor(i/10)*2}</option>`:'').join('')}</select>`
 for(let j=sec*10;j<sec*10+10;j++){
 let id='role'+j+'x'+(firmIndex*10+sec)
 html+=`<div class="line">${portrait(j)}<div><strong>${professions[j]}</strong><small>مستوى ${s.ranks[j]+1} • أساسي ${208+j%10*12+firmIndex*8+s.ranks[j]*54}</small></div>${btn(id)||'<b>وظيفتك</b>'}</div>`
 }
 }else if(page==='market'){
 html+=`<h2>سوق ${cities[s.c]} <small>حمولة ${sum(s.bag)} / ${capacity()} • ربح البيع ${F(s.profit)}</small></h2><input aria-label="اسم السلعة" placeholder="بحث في ٣٢٠ سلعة" oninput="filter=this.value.trim();$('items').innerHTML=marketList()" value="${esc(filter)}">${chips([...rows.map(r=>r[0]),'حمولتي'],cat,i=>`cat=${i};filter='';render()`)}<div class="marketbar"><button onclick="cat=16;filter='';render()">حمولتي</button> <button onclick="go('fly')">أسعار السفر</button> <button onclick="suggest()">أفضل صفقة</button></div><div id="items">${marketList()}</div>`
 }else if(page==='fly'){
 if(dest===s.c)dest=(dest+1)%5
 html+=`<div class="panel route"><div class="row"><strong>${cities[s.c]}</strong><span>···· ${icon('fly')} ····</span><strong>${cities[dest]}</strong></div><small>مطار المغادرة • الوصول في نفس اليوم</small></div><small>رحلة يومية • أميالك ${s.miles} • رسوم الوزن الزائد مشمولة</small>${chips(cities,dest,i=>`dest=${i};render()`)}${all.filter(a=>a.id.startsWith('fly'+dest+'x')).map((a,i)=>`<div class="panel"><div class="flex"><div class="plane" style="background-position:${i%2*100}% ${Math.floor(i/2)*100}%"></div><div><strong>${a.name}</strong><small>${a.info}</small></div></div><div class="wrap">${btn(a.id)}</div></div>`).join('')}${btn('miles')}<button onclick="go('docs')">الجواز والإقامة</button>`
 }else if(page==='goals')html+=goals.map(([n,t,_,r,k],i)=>`<div class="line"><div>${n}<small>${t} • ${r}</small></div>${s.earned.includes(i)?'<b>مكتمل</b>':`<button onclick="go('${k}')">اذهب</button>`}</div>`).join('')
 else if(page==='log')html+=`<h2>الثروة عبر الأيام</h2>${graph([...s.history,wealth()])}`+s.log.map(x=>`<div class="panel">${esc(x)}</div>`).join('')
 else if(page==='settings')html+=`<div class="wrap"><button onclick="welcome()">بطاقة البداية</button><button onclick="sound=!sound;keep('sound',sound?'y':'n');feedback();render()">الصوت ${sound?'مفعّل':'متوقف'}</button></div>`+`<h2>نقل التقدم</h2><p>انسخ الرمز قبل حذف اللعبة. يشمل اللعب الفردي فقط. الصق رمزًا محفوظًا ثم اختر استعادة.</p><textarea rows="5" id="backup">${btoa(encodeURIComponent(JSON.stringify(s)))}</textarea><div class="wrap"><button onclick="$('backup').select();document.execCommand('copy')">تحديد ونسخ</button><button onclick="importSave()">استعادة</button><button onclick="resetGame()">بداية جديدة</button></div>`

 else{
 let details={free:['سمعة '+s.rep+' • الفريق '+s.crew+'/٣','خبرة المالية '+s.skills[0]+' • التقنية '+s.skills[1]+' • النقل '+s.skills[2]],port:['الأسطول '+s.boat+' • حاويات '+s.boxes.length,'الشراء في المرسى وميناء اللؤلؤ • راجع تكلفة الشحن قبل فتح الحاوية'],homes:['دخل اليوم '+rent(),'تملّك العقار عند زيارة مدينته'],money:['ادخار '+F(s.bank)+' • دين '+F(s.debt),'السندات '+s.bonds.length+' • أيام الاستحقاق '+s.bonds.join('، ')],stocks:['بورصة المدن','الأسعار تتغير يوميًا وقد تنخفض'],cars:[cars[s.car],'الحالة '+s.wear+'٪ • السعة '+capacity()],life:['الصحة '+s.health+' • السعادة '+s.mood,'الطاقة '+s.e+' • '+(s.child?'أسرة وطفل':s.partner?'متزوج':'أعزب')],docs:['مكتب الخدمات','وثائق افتراضية داخل اللعبة'],build:['مناقصات اليوم','اشترِ المواد من قسم المقاولات في السوق • مشروع واحد يوميًا'],camels:[s.camel?camelTypes[s.camel.j]+' • جمال '+s.camel.beauty:'حظيرة الإبل','مرات الفوز '+s.wins]}
 html+=panel(...details[page])
 if(page==='money'){
 html+='<div class="panel bank"><div class="row"><span>بطاقة سِكّة • فردي</span>'+icon('money')+'</div><h2>'+F(s.cash)+' ر.س</h2><small>رصيد متاح • '+cities[s.c]+'</small><div class="row"><span>ادخار '+F(s.bank)+'</span><span>قسط '+Math.min(s.debt,210)+'</span></div></div>'
 }
 if(page==='port')html+='<div class="panel"><div class="row"><strong>مساحة الشحن</strong><b>'+sum(s.bag)+' / '+capacity()+'</b></div><div class="berth">'+Array.from({length:Math.min(24,capacity())},(_,i)=>'<i class="'+(i<sum(s.bag)/capacity()*Math.min(24,capacity())?'loaded':'')+'"></i>').join('')+'</div><small>كل حاوية مغلقة تُخزن منفصلة حتى التفريغ.</small></div>'
 if(page==='camels'&&s.camel)html+='<div class="panel">'+stat('مؤشر الجمال',s.camel.beauty,'#edbf7d')+'<p>سعر البيع '+F(camelValue())+' • المزاين يوم '+(s.day+(3-s.day%3)%3)+'</p></div>'
 if(page==='build')html+='<div class="wrap"><button onclick="cat=6;go(\'market\')">شراء مواد البناء</button><button onclick="go(\'docs\')">السجل التجاري</button></div>'

 if(page==='stocks')html+=graph(Array.from({length:10},(_,k)=>quote(0,s.day-9+k)))+'<small>بنك الساحل • مؤشر ١٠ أيام</small>'
 html+=cards(page)
 }
 $('view').innerHTML=html
 for(let chip of document.querySelectorAll('.chips .sel'))chip.parentElement.scrollLeft+=chip.getBoundingClientRect().left-chip.parentElement.getBoundingClientRect().left-chip.parentElement.clientWidth/2+chip.clientWidth/2
}


let play3D=null,stage='off',flying=null,customer='',sound=false,audioEngine,selectedPath=0
const loads=k=>{try{return localStorage.getItem('sikka.open.pref.'+k)||''}catch{return ''}}
function keep(k,v){try{localStorage.setItem('sikka.open.pref.'+k,v)}catch{}}
function feedback(up=false){
 
 if(!sound)return
 try{audioEngine=audioEngine||new AudioContext();audioEngine.resume()
 for(let [i,n] of (up?[392,494,587,784]:[554,740]).entries()){
 let o=audioEngine.createOscillator(),g=audioEngine.createGain(),a=audioEngine.currentTime+.085*i
 o.frequency.value=n;o.type='sine';g.gain.setValueAtTime(.001,a);g.gain.exponentialRampToValueAtTime(.08,a+.012);g.gain.exponentialRampToValueAtTime(.0001,a+.29)
 o.connect(g).connect(audioEngine.destination);o.start(a);o.stop(a+.32)
 }
 }catch{}
}
function sceneUI(kind){
 document.body.dataset.stage=kind;stage=kind
 $('world3').hidden=kind==='off'
 if(kind==='off'){play3D?.stop();return}
 if(!play3D)try{play3D=makeWorld($('city3'));$('world3').dataset.renderer=play3D.renderer}catch(err){$('world3').dataset.renderer='fallback';console.warn(err)}
 if(kind!=='flight')play3D?.play(kind)
}
function welcome(){
 sceneUI('intro')
 $('overlay3').innerHTML=`<div class="signature"><b>سِكّة</b><div>مُــدُن عَـلـى الـبَـحْـر</div></div><div class="landing"><h2>${customer?'أهلًا، '+esc(customer):'أول يوم في المرسى'}</h2><p>${customer?'اليوم '+s.day+' • '+cities[s.c]+' • '+F(wealth())+' ر.س':'في جيبك ١٤٠٠ ريال. من هنا تختار أول طريقك.'}</p><button class="launch" onclick="begin3()">${customer?'كمّل رحلتك':'ابدأ الحكاية'}　←</button><button class="sound" onclick="sound=!sound;keep('sound',sound?'y':'n');feedback();welcome()">${sound?'الصوت مفعّل':'تشغيل الصوت'}</button></div>`
}
function begin3(){
 feedback()
 if(customer){enterCity();return}
 $('overlay3').innerHTML=`<div class="landing pick"><small>بطاقة الوصول　 /　 ٠١</small><h2>اختار بدايتك</h2><input id="heroName" placeholder="اسمك في المدينة" maxlength="18" value="مسافر">${['التاجر • بضاعة بنّ مجانية','المهني • ٣ نقاط خبرة مالية','المسافر • ١٠ أميال للطيران'].map((n,i)=>`<button class="option ${i===selectedPath?'chosen':''}" onclick="selectedPath=${i};document.querySelectorAll('.option').forEach((b,j)=>b.classList.toggle('chosen',j===selectedPath))">${luxury(['market','jobs','fly'][i])}${n}</button>`).join('')}<button class="launch" onclick="accept3()">استلام بطاقة المدينة</button></div>`
}
function accept3(){
 customer=$('heroName').value.trim().slice(0,18)||'مسافر'
 keep('name',customer)
 if(!s.origin&&s.day===1&&!s.shift&&!s.sales&&!s.log.length){
 s.origin=selectedPath+1
 if(selectedPath===0)s.bag[0]+=Math.min(3,capacity()-sum(s.bag))
 if(selectedPath===1)s.skills[0]+=3
 if(selectedPath===2)s.miles+=10
 s.log.unshift('بداية الرحلة • '+['ثلاث وحدات بنّ','خبرة مالية','أميال مجانية'][selectedPath]);save()
 }
 feedback(true);enterCity()
}
function enterCity(){
 if(!document.body){render();return}
 page='today';filter='';all=actions();sceneUI('city');play3D?.home()
 let pins=['jobs','fly','market','money','port','homes']
 let a=goals.find((_,i)=>!s.earned.includes(i))
 $('overlay3').innerHTML=`<div class="cityHead"><div><small>${esc(customer)}　•　يوم ${s.day}</small><strong>${cities[s.c]}</strong></div><button onclick="go('money')">${F(s.cash)} ر.س</button><button onclick="sleep3()">⚡ ${s.e}　☾</button></div><div class="pins">${pins.map(k=>`<button class="pin" id="pin${k}" onclick="go('${k}')">${names[k]}</button>`).join('')}</div><div class="cityFoot"><div class="mission"><button onclick="go('${a?a[4]:'goals'}')">${luxury('goals')} <span>${a?a[1]:'أكملت كل الأهداف'}<small>${a?'مكافأة '+a[3]+' ر.س':'واصل بناء ثروتك'}</small></span></button><button onclick="go('log')">السجل</button></div><div class="dock">${['jobs','market','fly','map'].map(k=>`<button onclick="go('${k}')">${luxury(k==='map'?'settings':k)}${k==='map'?'الدليل':names[k]}</button>`).join('')}</div></div>`
 if(!play3D)document.querySelector('.pins').style.display='none'
}
function sleep3(){
 sceneUI('off');render();ask('sleep')
}
function navigate(k){
 if(stage==='flight')return
 feedback()
 if(k==='today'&&customer){enterCity();return}
 if(document.body)sceneUI('off')
 page=k;filter='';render();window.scrollTo(0,0)
 if(document.body&&!matchMedia('(prefers-reduced-motion:reduce)').matches)$('view').animate([{opacity:.35,transform:'translateY(16px)'},{opacity:1,transform:'none'}],{duration:240,easing:'ease-out'})
}
function ticket(a){
 let to=Number(a.id.slice(3,4)),type=Number(a.id.at(-1))
 modal(`<div class="boarding"><div class="row"><strong>سِكّة للطيران</strong><span dir="ltr">SK ${s.day*10+to}</span></div><div class="row route"><strong>${cities[s.c]}</strong>✈<strong>${cities[to]}</strong></div><div class="row"><span>${esc(customer)} • ${['عادية','سريعة','خاصة','نفاثة'][type]}</span><span>بوابة ${to+1}</span></div><p>${a.info}</p><div class="row"><span>الحمولة ${sum(s.bag)}</span><span>⚡ ${a.e}</span><strong>${F(a.p)} ر.س</strong></div><div class="barcode"></div></div><div class="wrap"><button class="go" onclick="commit()">تأكيد وإقلاع</button><button onclick="$('sheet').close()">رجوع</button></div>`)
}
function fly3(a,from,msg){
 let type=+a.id.at(-1)
 flying={type,from,msg};sceneUI('flight')
 $('overlay3').innerHTML=`<div class="cityHead"><strong>${cities[from]}　✈　${cities[s.c]}</strong><button onclick="endFlight()">تخطّي</button></div><div class="landing"><h2 id="flightStage">جاهز للإقلاع</h2><div class="track"><div id="flightMeter"></div></div><p>SK ${s.day*10+s.c}　 •　 ${sum(s.bag)} وحدة شحن</p></div>`
 if(play3D&&!matchMedia('(prefers-reduced-motion:reduce)').matches)play3D.play('flight',flying)
 else setTimeout(endFlight,700)
}
function endFlight(){
 if(!flying)return
 let msg=flying.msg;flying=null;feedback(true);enterCity()
 modal(`<b>تم الوصول إلى ${cities[s.c]}</b><h2>${sum(s.bag)?'حان وقت البيع':'مرحبًا بك'}</h2><p>${esc(msg)}</p><div class="wrap"><button class="go" onclick="$('sheet').close();cat=${sum(s.bag)?16:0};go('market')">السوق</button><button onclick="$('sheet').close()">المدينة</button></div>`)
}
function commit3(){
 let a=active;active=null;$('sheet').close();if(!a)return
 let from=s.c
 try{
 let msg=perform(a);feedback(true)
 if(document.body&&a.id.startsWith('fly')){fly3(a,from,msg);return}
 show(msg)
 if(a.id==='sleep'&&customer)enterCity();else render()
 }catch(e){show(e.message)}
}
if(document.body){
 customer=loads('name');sound=loads('sound')==='y'
 if(customer)enterCity();else welcome()
}else render()


