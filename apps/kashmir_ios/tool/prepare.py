"""Complete the source checkout with an official Flutter Runner and licensed assets."""
from pathlib import Path
import json, os, shutil, subprocess, tempfile, urllib.request
from PIL import Image

app = Path(__file__).resolve().parents[1]
repo = app.parents[1]
assets = app / 'assets'
assets.mkdir(exist_ok=True)
shutil.copyfile(repo / 'public/assets/hero.jpg', assets / 'hero.jpg')
for family, path, filename in [('Inter','inter','Inter%5Bopsz,wght%5D.ttf'), ('Cormorant','cormorantgaramond','CormorantGaramond%5Bwght%5D.ttf')]:
    root = 'https://raw.githubusercontent.com/google/fonts/main/ofl/' + path + '/'
    for source, target in [(filename,family+'.ttf'),('OFL.txt',family+'-OFL.txt')]:
        with urllib.request.urlopen(root+source, timeout=30) as res:
            (assets / target).write_bytes(res.read())
if not (app / 'ios/Runner.xcodeproj').exists():
    with tempfile.TemporaryDirectory() as tmp:
        target=Path(tmp)/'app'
        subprocess.run(['flutter','create','--no-pub','--platforms=ios','--org','uz.kashmirdecor','--project-name','app',str(target)],check=True)
        shutil.copytree(target/'ios',app/'ios',dirs_exist_ok=True)
        shutil.copyfile(target/'.metadata',app/'.metadata')
    p=app/'ios/Runner/Info.plist'
    import plistlib
    info=plistlib.loads(p.read_bytes())
    info['CFBundleDisplayName']='Kashmir Decor'
    info['CFBundleName']='Kashmir Decor'
    p.write_bytes(plistlib.dumps(info))
    icons=app/'ios/Runner/Assets.xcassets/AppIcon.appiconset'
    img=Image.open(repo/'public/icon-512.png').convert('RGB')
    for item in json.loads((icons/'Contents.json').read_text())['images']:
        if 'filename' not in item: continue
        size=round(float(item['size'].split('x')[0])*int(item['scale'][0]))
        img.resize((size,size), Image.Resampling.LANCZOS).save(icons/item['filename'])
