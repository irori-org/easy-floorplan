"""Assemble the README overview video from a CDP screencast take.

Resamples the variable-interval frames from capture.mjs onto a constant 30 fps
timeline aligned to the story clock ('epoch' event in events.json), then encodes
an H.264 MP4 ready for GitHub README playback.

Usage:
    python3 docker/video/edit.py <frames-dir> <output-mp4>
"""
from pathlib import Path
import json
import subprocess
import sys

if len(sys.argv) != 3:
    raise SystemExit('Usage: python3 docker/video/edit.py <frames-dir> <output-mp4>')

take = Path(sys.argv[1]).resolve()
final = Path(sys.argv[2]).resolve()
final.parent.mkdir(parents=True, exist_ok=True)

events = json.loads((take / 'events.json').read_text())
manifest = json.loads((take / 'manifest.json').read_text())
epoch = next(e['data'] for e in events if e['event'] == 'epoch')

fps = 30
end = max(e['t'] for e in events) / 1000
frames = [((f['epoch'] - epoch) / 1000, f['file']) for f in manifest]
if not frames:
    raise SystemExit('No frames found in manifest.json.')

concat_list = take / 'concat-30fps.txt'
lines = []
j = 0
for n in range(int(end * fps)):
    t = n / fps
    while j + 1 < len(frames) and frames[j + 1][0] <= t:
        j += 1
    lines.append(f"file '{take / frames[j][1]}'\nduration {1 / fps:.6f}")
concat_list.write_text('\n'.join(lines) + '\n')

subprocess.run(
    [
        'ffmpeg', '-y', '-hide_banner', '-loglevel', 'error',
        '-f', 'concat', '-safe', '0', '-i', str(concat_list),
        '-vf', f'fps={fps},format=yuv420p',
        '-c:v', 'libx264', '-preset', 'slow', '-crf', '20',
        '-threads', '2', '-pix_fmt', 'yuv420p', '-an',
        '-movflags', '+faststart', str(final),
    ],
    check=True,
)

scenes = [
    {'scene': e['data'], 't_sec': round(e['t'] / 1000, 3)}
    for e in events
    if e['event'] == 'scene'
]
summary = {
    'output': str(final),
    'bytes': final.stat().st_size,
    'seconds': round(end, 2),
    'fps': fps,
    'frames': int(end * fps),
    'scenes': scenes,
}
(final.with_suffix('.json')).write_text(json.dumps(summary, indent=2) + '\n')
print(f'Created {final.name}: {end:.2f} s ({final.stat().st_size:,} bytes)')
