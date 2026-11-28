const rad=Math.PI/180,rev=x=>{x=x%360;return x<0?x+360:x};
const sin=x=>Math.sin(x*rad),cos=x=>Math.cos(x*rad),atan2=(y,x)=>Math.atan2(y,x)/rad;
function dnum(ms){return (ms/86400000+2440587.5)-2451543.5}
const EL={Sun:d=>({N:0,i:0,w:282.9404+4.70935e-5*d,a:1,e:0.016709-1.151e-9*d,M:356.0470+0.9856002585*d}),
Moon:d=>({N:125.1228-0.0529538083*d,i:5.1454,w:318.0634+0.1643573223*d,a:60.2666,e:0.054900,M:115.3654+13.0649929509*d}),
Mercury:d=>({N:48.3313+3.24587e-5*d,i:7.0047+5.00e-8*d,w:29.1241+1.01444e-5*d,a:0.387098,e:0.205635+5.59e-10*d,M:168.6562+4.0923344368*d}),
Venus:d=>({N:76.6799+2.46590e-5*d,i:3.3946+2.75e-8*d,w:54.8910+1.38374e-5*d,a:0.723330,e:0.006773-1.302e-9*d,M:48.0052+1.6021302244*d}),
Mars:d=>({N:49.5574+2.11081e-5*d,i:1.8497-1.78e-8*d,w:286.5016+2.92961e-5*d,a:1.523688,e:0.093405+2.516e-9*d,M:18.6021+0.5240207766*d}),
Jupiter:d=>({N:100.4542+2.76854e-5*d,i:1.3030-1.557e-7*d,w:273.8777+1.64505e-5*d,a:5.20256,e:0.048498+4.469e-9*d,M:19.8950+0.0830853001*d}),
Saturn:d=>({N:113.6634+2.38980e-5*d,i:2.4886-1.081e-7*d,w:339.3939+2.97661e-5*d,a:9.55475,e:0.055546-9.499e-9*d,M:316.9670+0.0334442282*d})};
function helio(name,d){const o=EL[name](d);let M=rev(o.M);let E=M+(180/Math.PI)*o.e*sin(M)*(1+o.e*cos(M));for(let k=0;k<8;k++){E=E-(E-(180/Math.PI)*o.e*sin(E)-M)/(1-o.e*cos(E))}
const xv=o.a*(cos(E)-o.e),yv=o.a*Math.sqrt(1-o.e*o.e)*sin(E),v=atan2(yv,xv),r=Math.hypot(xv,yv);
const xh=r*(cos(o.N)*cos(v+o.w)-sin(o.N)*sin(v+o.w)*cos(o.i)),yh=r*(sin(o.N)*cos(v+o.w)+cos(o.N)*sin(v+o.w)*cos(o.i)),zh=r*sin(v+o.w)*sin(o.i);return{x:xh,y:yh,z:zh}}
function lon(name,ms){const d=dnum(ms);const S=helio('Sun',d); // Sun's geocentric = this (earth->sun direction), earth helio = -S
 if(name==='Sun'||name==='Moon'){const p=helio(name,d);return rev(atan2(p.y,p.x))}
 const p=helio(name,d);const gx=p.x+S.x,gy=p.y+S.y;return rev(atan2(gy,gx))}
module.exports={lon};
if(require.main===module){const t=(s)=>Date.parse(s);for(const s of ['2026-11-09T07:02:00Z','2026-11-24T14:53:00Z']){const el=rev(lon('Moon',t(s))-lon('Sun',t(s)));console.log(s,'moon-sun elongation',el.toFixed(1))}
 console.log('Sun lon 2026-11-28',lon('Sun',t('2026-11-28T12:00:00Z')).toFixed(1),'(expect ~246)');}
