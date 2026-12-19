"""Small integration test. Use synthetic geometry, never the user's footage."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

try:
    import av
except ImportError:
    av = None

KIT = Path(__file__).resolve().parents[1]
FFMPEG = os.environ.get('FFMPEG') or shutil.which('ffmpeg')
if not FFMPEG:
    try:
        import imageio_ffmpeg
        FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        pass

SCENE = """
export function build({THREE, TL}) {
  const root=new THREE.Group();
  const cam=new THREE.OrthographicCamera(0, TL.w, TL.h, 0, .1, 10);
  cam.position.z=5;
  const card=new THREE.Mesh(new THREE.PlaneGeometry(12,40), new THREE.MeshBasicMaterial({color:0x000000}));
  root.add(card);
  return {root, cam, overlay(){}, update(t){card.position.set(20+120*t,TL.h/2,0)}};
}
"""


@unittest.skipUnless(av and FFMPEG and shutil.which('node') and (KIT/'node_modules/@napi-rs/canvas').exists(),
                     'Requires the Node renderer, FFmpeg and PyAV')
class PlaybackTest(unittest.TestCase):
    def test_each_source_frame_is_drawn_including_between_30_hz_samples(self):
        self.check_render([])

    def test_cpu_parallel_chunks_keep_absolute_source_times(self):
        self.check_render(['--cpu', '--jobs=2'])

    def check_render(self, flags):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root/'scene.js').write_text(SCENE, encoding='utf8')
            tl = dict(mode='kids_mv', fps=60, duration=.5, w=320, h=180, lines=[],
                      grain=False, delivery='playback')
            (root/'timeline.json').write_text(json.dumps(tl), encoding='utf8')
            path = root/'out.mp4'
            subprocess.run(['node', str(KIT/'render.mjs'), 'video', path.name, '5', '28', *flags],
                           cwd=root, env={**os.environ, 'FFMPEG': FFMPEG}, check=True)
            data = path.read_bytes()
            self.assertLess(data.index(b'moov'), data.index(b'mdat'))
            with av.open(str(path)) as clip:
                stream = clip.streams.video[0]
                self.assertEqual(stream.average_rate, 60)
                self.assertEqual(stream.codec_context.pix_fmt, 'yuv420p')
                positions = []
                for i, frame in enumerate(clip.decode(video=0)):
                    self.assertAlmostEqual(frame.time, i/60, places=7)
                    row = bytes(frame.planes[0])[90*frame.planes[0].line_size:][:320]
                    positions.append(next(k for k, y in enumerate(row) if y < 80))
                # Left edge at x=20-6 + 120*t. A duplicated 30 Hz input would fail.
                self.assertEqual(positions, [14+2*f for f in range(5,28)])
