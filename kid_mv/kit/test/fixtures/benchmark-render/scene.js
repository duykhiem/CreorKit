// Synthetic scene only. The black/white strip lets the benchmark detect
// reordered, duplicated, missing or vertically flipped output frames.
export function build(context) {
  const stage = context.Kids.stage(context);
  const overlay = stage.overlay;
  stage.overlay = (ctx, t, state) => {
    overlay(ctx, t, state);
    const frame = Math.round(t * context.TL.fps);
    ctx.save();
    ctx.resetTransform();
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = ((frame | 0x4000) >> i) & 1 ? '#fff' : '#000';
      ctx.fillRect(i * 16, 0, 16, 16);
    }
    ctx.restore();
  };
  return stage;
}
