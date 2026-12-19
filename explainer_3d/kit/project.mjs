import {existsSync, readFileSync} from 'node:fs';
import {join} from 'node:path';

// Model previews can contain just a timeline and scene, without a script.
export function readTimeline(root) {
  const read = file => JSON.parse(readFileSync(join(root, file), 'utf8'));
  const timeline = read('timeline.json');
  if (existsSync(join(root, 'song.json')) ||
      (existsSync(join(root, 'creorkit.json')) && read('creorkit.json').engine !== 'explainer_3d') ||
      (timeline.mode != null && timeline.mode !== 'explainer_3d')) {
    throw Error('Project engine conflict. Expected explainer_3d.');
  }
  return timeline;
}
