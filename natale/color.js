const COLORS = ["red","blue","yellow","green","neutral","dark"];
/* colore: pixel RGBA -> bucket */
export function pixelBucket(r, g, b) {
  const max = Math.max(r,g,b)/255, min = Math.min(r,g,b)/255, d = max-min, l = (max+min)/2;
  const s = d === 0 ? 0 : d/(1-Math.abs(2*l-1));
  if (l < 0.18) return 'dark';
  if (l > 0.92 || s < 0.18 || d < 0.14) return l < 0.3 ? 'dark' : 'neutral';
  const R=r/255,G=g/255,B=b/255;
  const h = 60*(max===R ? ((G-B)/d+6)%6 : max===G ? (B-R)/d+2 : (R-G)/d+4);
  return h < 20 || h >= 320 ? 'red' : h < 70 ? 'yellow' : h < 165 ? 'green' : 'blue';
}
export function dominantColor(px, w, h) {
  const n = Object.fromEntries(COLORS.map(c => [c,0]));
  for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
    const i=(y*w+x)*4, dx=(x+.5)/w-.5, dy=(y+.5)/h-.5;
    const c = pixelBucket(px[i],px[i+1],px[i+2]);
    // il centro pesa di più; i colori vivi battono sfondi spenti
    n[c] += Math.max(0,1-10*(dx*dx+dy*dy)) * (c==='neutral'||c==='dark' ? 1 : 1+1.5*(Math.max(px[i],px[i+1],px[i+2])-Math.min(px[i],px[i+1],px[i+2]))/255);
  }
  return COLORS.reduce((a,c) => n[c] > n[a] ? c : a);
}

