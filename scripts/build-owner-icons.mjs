import sharp from "sharp";
import { mkdir } from "node:fs/promises";
await mkdir("public/owner",{recursive:true});
for(const size of [192,512])await sharp("public/images/brand/sproutessence-logo.webp").resize(Math.round(size*.8),Math.round(size*.8),{fit:"contain",background:"#ffffff"}).extend({top:Math.floor(size*.1),bottom:size-Math.round(size*.8)-Math.floor(size*.1),left:Math.floor(size*.1),right:size-Math.round(size*.8)-Math.floor(size*.1),background:"#ffffff"}).png().toFile(`public/owner/icon-${size}.png`);
console.log("Owner app icons generated from the existing logo.");
