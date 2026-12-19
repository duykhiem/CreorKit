// Director supplies camera, cast, paths, story objects and scenery via the timeline.
export function build(context) {
  return context.Kids.stage(context);
}
