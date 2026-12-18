from pathlib import Path
import subprocess,sys
subprocess.run(['node','build.cjs'],check=True)
html=Path('work/offline.html').read_text(encoding='utf8')
for m in range(0,43333,2000):
    Path('segment.html').write_text(html.replace('<script>',f'<script>(()=>{{if(globalThis.__raceProbe)return;globalThis.segmentStart={m};globalThis.segmentEnd={m+2000};',1).replace('</script></body>', '})();</script></body>'),encoding='utf8')
    subprocess.run([sys.executable,str(Path.home()/'.codex/skills/race-course-rehearsal/scripts/package_segment.py'),'--race','osaka-2026-marathon','--total-m','43332.9','--start-m',str(m),'--input','segment.html','--out-dir','release','--replace'],check=True)

