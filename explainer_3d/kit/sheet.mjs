// Contact sheet from existing CreorKit renders, always in pairs of label and image.
import {createCanvas,loadImage,GlobalFonts} from '@napi-rs/canvas';
import {fileURLToPath} from 'node:url';
import fs from 'node:fs';
const [out,...args]=process.argv.slice(2);
if(!out||args.length<2||args.length%2||!out.endsWith('.png')) throw Error('node explainer_3d/kit/sheet.mjs out.png "View 1" image.png ...');
for(const sub of ['vietnamese','latin-ext','latin']){
 const f=fileURLToPath(new URL('./node_modules/@fontsource/be-vietnam-pro/files/be-vietnam-pro-'+sub+'-600-normal.woff2',import.meta.url));
 GlobalFonts.registerFromPath(f,'Be Vietnam Pro');
}
const count=args.length/2,cols=Math.min(3,count),rows=Math.ceil(count/cols);
const w=432,h=768,pad=18,title=68;
const canvas=createCanvas(cols*(w+pad)+pad,rows*(h+title+pad)+pad);
const c=canvas.getContext('2d');
c.fillStyle='#14212a';c.fillRect(0,0,canvas.width,canvas.height);
c.font='600 25px "Be Vietnam Pro"';c.textBaseline='middle';c.imageSmoothingQuality='high';
for(let i=0;i<count;i++){
 const image=await loadImage(fs.readFileSync(args[i*2+1]));
 const x=pad+i%cols*(w+pad),y=pad+Math.floor(i/cols)*(h+title+pad),s=Math.min(w/image.width,h/image.height);
 c.drawImage(image,x+(w-image.width*s)/2,y+(h-image.height*s)/2,image.width*s,image.height*s);
 c.fillStyle='#8bdbcc';c.fillText(String(i+1).padStart(2,'0'),x+4,y+h+title/2);
 c.fillStyle='#f2f6f6';c.fillText(args[2*i],x+56,y+h+title/2,w-60);
}
fs.writeFileSync(out,await canvas.encode('png'));
