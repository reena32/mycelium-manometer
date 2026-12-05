export function path(ctx, points, color, width = 1) {
  ctx.beginPath();
  points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}
export function ellipse(ctx,x,y,rx,ry,color,fill = false) {
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  if (fill) { ctx.fillStyle = color; ctx.fill(); }
  else { ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.stroke(); }
}
export function label(ctx, value, x, y, size, color, align = 'center') {
  ctx.font = size + 'px Consolas, monospace';
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(value,x,y);
}

export function gradient(c,x,y,xx,yy,...colors) {
  const g=c.createLinearGradient(x,y,xx,yy);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  return g;
}
export function halo(c,x,y,r,color) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color); g.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=g; c.fillRect(x-r,y-r,2*r,2*r);
}
export function plate(c,x,y,w,h,r,fill,stroke) {
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
  if(stroke){c.lineWidth=1;c.strokeStyle=stroke;c.stroke();}
}
