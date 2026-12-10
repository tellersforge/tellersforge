import sys,os
from PIL import Image, ImageChops, ImageStat
a,b=sys.argv[1],sys.argv[2]
bad=[]
for f in sorted(os.listdir(b)):
    if not f.endswith('.png'): continue
    pa=os.path.join(a,f)
    if not os.path.exists(pa): bad.append((f,'missing')); continue
    x=Image.open(pa).convert('RGBA'); y=Image.open(os.path.join(b,f)).convert('RGBA')
    if x.size!=y.size: bad.append((f,'size',x.size,y.size)); continue
    d=ImageChops.difference(x,y); st=ImageStat.Stat(d)
    m=sum(st.mean)/4; mx=max(v[1] for v in d.getextrema())
    big=sum(1 for p in d.getdata() if max(p)>40)/ (x.size[0]*x.size[1])
    if m>1.0 or big>0.01: bad.append((f,round(m,2),mx,round(big*100,2)))
print(len(bad),'flagged'); 
for x in bad: print(x)
