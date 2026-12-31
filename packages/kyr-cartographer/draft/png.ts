import { deflateSync } from 'node:zlib';
export const png=(w:number,h:number,d:Uint8ClampedArray)=>{const raw=new Uint8Array((w*3+1)*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const a=d[(y*w+x)*4+3]!/255;for(let i=0;i<3;i++)raw[y*(w*3+1)+1+x*3+i]=d[(y*w+x)*4+i]!*a+[10,11,14][i]!*(1-a);}
 const chunk=(t:string,b:Uint8Array)=>{const o=Buffer.alloc(b.length+12);o.writeUInt32BE(b.length,0);o.write(t,4);o.set(b,8);o.writeUInt32BE(Bun.hash.crc32(o.subarray(4,b.length+8)),b.length+8);return o;};
 const hd=Buffer.alloc(13);hd.writeUInt32BE(w,0);hd.writeUInt32BE(h,4);hd[8]=8;hd[9]=2;return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',hd),chunk('IDAT',deflateSync(raw)),chunk('IEND',new Uint8Array())]);};
