"""blender -b -P model.py: rebuild the runtime meshes beside this script."""
import bpy, json, math, os, random
from math import sin, cos, pi
random.seed(53)
library={}
def begin():
    global v,f,c
    v=[];f=[];c=[]
def surface(points,faces,color):
    start=len(v);v.extend((x,-z,y) for x,y,z in points)
    for face in faces:f.append(tuple(i+start for i in face));c.append(color)
def finish(name):
    m=bpy.data.meshes.new(name);m.from_pydata(v,[],f);m.update()
    obj=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(obj)
    palette=list(dict.fromkeys(c))
    for tint in palette:
        mat=bpy.data.materials.get(tint) or bpy.data.materials.new(tint)
        mat.diffuse_color=tuple(int(tint[i:i+2],16)/255 for i in (0,2,4))+(1,)
        m.materials.append(mat)
    for face,tint in zip(m.polygons,c):face.material_index=palette.index(tint)
    m.calc_loop_triangles()
    library[name]=[[round(n,3) for p in m.vertices for n in (p.co.x,p.co.z,-p.co.y)],[n for t in m.loop_triangles for n in (*t.vertices,t.material_index)],palette]
def box(x,y,z,w,h,d,col):
    surface([(x+i*w/2,y+j*h/2,z+k*d/2) for k in (-1,1) for j in (-1,1) for i in (-1,1)],[(0,2,3,1),(4,5,7,6),(0,4,6,2),(1,3,7,5),(2,6,7,3),(0,1,5,4)],col)
def rings(x,y,z,levels,col,n=8):
    p=[(x+w*cos(i*2*pi/n),y+h,z+d*sin(i*2*pi/n)) for h,w,d in levels for i in range(n)]
    faces=[tuple(range(n)),tuple(reversed(range(len(p)-n,len(p))))]
    for j in range(len(levels)-1):
        for i in range(n):
            a=j*n+i;b=j*n+(i+1)%n;faces.append((a,a+n,b+n,b))
    surface(p,faces,col)
def oval(x,y,z,w,h,d,col):
    rings(x,y,z,[(h*t,w*r,d*r) for t,r in [(-1,.12),(-.55,.81),(.1,1),(.65,.79),(1,.18)]],col)
def pot(x,y,z,s):
    rings(x,y,z,[(0,.19*s,.19*s),(.4*s,.3*s,.3*s)],'bd8064')
    for i in range(5):oval(x+.14*s*cos(i*2),y+(.52+i%2*.16)*s,z+.14*s*sin(i*2),.14*s,.24*s,.13*s,['7a9c5a','99b873'][i%2])
wood='78583f';cream='f1dab2'
for name,accent in [('flower','91ad91'),('bread','c77f66'),('home','98a8ba')]:
    begin();box(0,.08,0,6,.16,4.8,'bc9976')
    for i in range(15):box(-2.8+i*.4,.17,0,.38,.02,4.7,['e8c69e','e4c099'][i%2])
    box(0,1.55,-2.34,6,3,.18,cream)
    for x in [-2.94,2.94]:
        box(x,1.55,0,.16,3,4.7,cream)
        for z in [-2.25,0,2.25]:box(x,1.55,z,.23,3.1,.2,wood)
    for x in [-2.8,-1.4,0,1.4,2.8]:box(x,1.55,-2.2,.12,3,.15,wood)
    for y in [.68,1.34,2]:
        box(-1.3,y,-1.88,2.8,.1,.55,wood)
        for j in range(5):
            x=-2.43+j*.55
            if name=='flower':pot(x,y+.06,-1.88,.68)
            elif name=='bread':oval(x,y+.17,-1.86,.22,.14,.16,['ce9555','e1ac69'][j%2])
            else:box(x,y+.23,-1.86,.29,.34,.27,['96a88d','c79684','a28e9a'][j%3])
    box(1.7,.57,-1.3,1.85,.85,.8,accent);box(1.7,1.05,-1.3,2,.13,1,'f9e4ba');pot(2.2,1.12,-1.3,.7)
    pot(-2.44,.18,1.75,1.25);box(-1.64,.2,.6,1.9,.03,1.65,accent)
    if name=='home':
        box(-1.7,.45,.48,1.5,.48,2,wood);box(-1.7,.73,.58,1.48,.18,1.62,'9cb696');box(-1.7,.77,-.31,1,.18,.4,'fbebcf')
    for j in range(9):box(.85+j*.21,.57,-.875,.065,.7,.05,'c39a72')
    box(0,2.15,-2.18,.85,.95,.06,'a9825a');box(0,2.15,-2.13,.71,.81,.05,'f1dcad')
    for k in range(3):oval(-.19+k*.16,2.02+k*.1,-2.08,.1,.16,.025,accent)
    rings(.64,2.24,-.63,[(0,.13,.13),(.08,.27,.27),(.36,.29,.29),(.5,.12,.12)],'f2c799',12)
    if name=='flower':
        for j in range(5):
            for k in range(4):oval(-2.43+j*.55+cos(k*2)*.09,1.90+sin(k)*.045,-1.82+sin(k*2)*.09,.08,.08,.07,['f3ada3','f1d184','c3a2d2','f0d9b1','edb4c6'][j])
    if name=='bread':
        for k in range(4):oval(1.05+k*.25,1.16,-1.18,.1,.12,.32,'d9a25e')
    finish(name);begin()
    for x in [-1.98,1.98]:
        box(x,1.55,2.3,1.98,3,.18,cream);box(x,1.67,2.42,1.55,1.46,.12,wood)
        box(x,1.67,2.49,1.38,1.26,.06,'a5c2bc')
        for dx in [-.46,0,.46]:box(x+dx,1.67,2.56,.055,1.26,.06,wood)
        box(x,1.66,2.55,1.4,.06,.08,wood);box(x,.88,2.57,1.75,.12,.34,wood)
    for x in [-2.94,-.99,.99,2.94]:box(x,1.55,2.43,.16,3.05,.17,wood)
    for i in range(4):box(-.68+i*.45,2.43,2.5,.42,.58+(i%2)*.08,.1,accent)
    for side in [-1,1]:
        for j in range(8):
            z=j*.385;end=z+.393
            def roof(z):return 3.07+1.5*max(0,1-z/3.1)**1.43
            for k in range(12):
                x=-3.47+k*.58
                color=(['657c82','71888b','82958f','728783'] if name!='bread' else ['ac7765','ba8069','c18a73','b87f6a'])[(k*3+j)%4]
                surface([(x,roof(z),side*z),(x+.57,roof(z),side*z),(x+.58,roof(end),side*end),(x,roof(end),side*end)],[(0,1,2,3)],color)
    box(0,4.59,0,7,.14,.23,wood)
    for x in [-3,3]:surface([(x,3,-2.8),(x,4.5,0),(x,3,2.8)],[(0,1,2)],cream)
    finish(name+'Cover')
for kind in ['spruce','maple','sakura']:
    begin();rings(0,0,0,[(0,.33,.33),(1,.23,.24),(4.4,.12,.13)],'836a53')
    if kind=='spruce':
        for i in range(4):
            w=1.65-i*.3;rings(0,1+i*.87,0,[(0,w*.88,w*.88),(.22,w,w),(2.1,.04,.04)],['547f72','669384','80a892','97bba0'][i],11)
    else:
        for i in range(13):
            a=i*2.4;r=1.24 if i<9 else .6
            oval(cos(a)*r,3+i*.135,sin(a)*r,1.4,1.08,1.23,(['8cb778','a8c97f','b8d68d','92bd74'] if kind=='maple' else ['edb0ad','ffcbc1','efb9c6','f9c5b9'])[i%4])
    finish(kind)
begin()
for x in [-2.15,2.15]:
    rings(x,0,0,[(0,.22,.22),(4,.17,.17)],'b96649')
    rings(x,0,0,[(0,.24,.24),(.52,.23,.23)],'605a50')
box(0,3.22,0,5.1,.23,.3,'b76148');box(0,4,0,5.9,.28,.5,'bf6f50')
for i in range(11):box(-3+i*.6,4.19+(i-5)**2*.01,0,.62,.18,.61,'4b605d')
finish('torii')
def trail(z):return (4.5*sin(z*.118)+1.6*sin(z*.22))*min(1,max(0,(z+4)/12))
def height(z):
    t=min(1,max(0,(z+6)/55));return 12*t*t*(3-2*t)
begin()
for z in range(-60,60,3):
    for x in range(-36,36,3):surface([(x+i,height(z+j)-.03,z+j) for i,j in [(0,0),(0,3),(3,3),(3,0)]],[(0,1,2,3)],random.choice(['a8c781','a9c882','a8c781','a9c882']))
finish('meadow');begin()
for z in range(-54,56):
    for a,b,col in [(-2.25,-2,'c5c397'),(-2,2,'e2ce9f'),(2,2.25,'c5c397')]:
        surface([(trail(z+t)+dx,height(z+t)+.065,z+t) for t,dx in [(0,a),(1,a),(1,b),(0,b)]],[(0,1,2,3)],col)
finish('path')
asset_dir=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../app/src/main/assets/town')
def save_models(filename,prefix):
    with open(os.path.join(asset_dir,filename),'w') as out:
        out.write(prefix+json.dumps(library,separators=(',',':'))+';')
save_models('models.js','const MODEL=')
library.clear()
begin()
# Kasuga-style stone lantern: a splayed foot, tapered column and concave cap.
rings(0,0,0,[(0,.43,.43),(.12,.43,.43),(.22,.30,.30)],'827e72')
rings(0,.2,0,[(0,.25,.25),(.12,.19,.19),(.66,.15,.15),(.78,.26,.26)],'9b9785')
rings(0,.97,0,[(0,.28,.28),(.1,.38,.38),(.16,.34,.34)],'77796d',8)
for x in [-.19,.19]:
    for z in [-.19,.19]:box(x,1.34,z,.072,.42,.072,'716e65')
rings(0,1.55,0,[(0,.54,.54),(.065,.55,.55),(.14,.39,.39),(.31,.21,.21),(.35,.13,.13)],'667368',8)
oval(0,1.99,0,.12,.15,.12,'8a9180')
finish('stoneLantern')
begin()
# Exposed rafter tails and scalloped ridge end-caps on the timber shop roofs.
for side in [-1,1]:
    box(0,3.04,side*2.82,6.94,.12,.15,'725841')
    for i in range(17):
        box(-3.2+i*.4,3.01,side*2.88,.11,.11,.38,'986f4e')
    oval(side*3.47,4.57,0,.10,.17,.19,'586968')
finish('roofTrim')
begin()
# Sheltered snowbanks curve around the upper meadow, clear of the trail.
for i in range(23):
    z=36+(i*7)%20
    x=trail(z)+(1 if i%2 else -1)*(6+(i*3)%7)
    edge=[]
    for j in range(12):
        a=j*pi/6
        xx=x+cos(a)*(1.4+i%3*.45)*(1+.12*sin(3*a+i))
        zz=z+sin(a)*(.9+i%4*.17)
        edge.append((xx,height(zz)+.08,zz))
    for j in range(12):
        surface([(x,height(z)+.24,z),edge[(j+1)%12],edge[j]],[(0,1,2)],['ecede3','dbe7e2','f4f0e4'][(j//4+i)%3])
finish('summitSnow')
with open(os.path.join(asset_dir,'street-models.js'),'w') as out:
    out.write('Object.assign(MODEL,'+json.dumps(library,separators=(',',':'))+');')
