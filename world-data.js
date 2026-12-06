// Lossless row-delta storage keeps the test map inside the Worker upload budget.
import data from './packed-world-data.json';
for(const world of [data,...Object.values(data.maps)]){
 const g=world.ground;if(!g?.hPacked)continue;
 const bytes=Uint8Array.from(atob(g.hPacked),c=>c.charCodeAt(0)),heights=[];let offset=0,last=0;
 for(let i=0;i<g.nx*g.nz;i++){let n=0,shift=0,b;do{b=bytes[offset++];n|=(b&127)<<shift;shift+=7;}while(b&128);const delta=(n&1)?-(n+1)/2:n/2;last=(i%g.nx?last:0)+delta;heights.push(last/100);}
 g.h=heights;delete g.hPacked;
}
export default data;
