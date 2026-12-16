"""Blender --background --factory-startup --python scripts/bake-landmarks.py
Build the island landmarks and level medal and bake triangulated, millimetre-grid meshes.
The web build needs neither a loader nor a runtime modelling dependency.
"""
import bpy
import bmesh
import math
import json
from pathlib import Path
from mathutils import Vector, Matrix

TAU = math.tau
cos, sin = math.cos, math.sin
scene = bpy.context.scene
for obj in list(scene.objects):
    bpy.data.objects.remove(obj, do_unlink=True)
palette = ['27304a','593844','88513d','c37d4b','ebaf5b','ffe19a','ffefcc',
           '305260','207174','40938a','bee4d9','a62e40','e25743','816864',
           'fff9f0','ffce64','4cabca','794841','042d29','066340','00b7ba','c42743',
           '59627a','8990a1','c3a4ff','764fc1']
mats=[]
for i, rgb in enumerate(palette):
    m=bpy.data.materials.new('pigment '+rgb)
    m.diffuse_color=tuple((int(rgb[j:j+2],16)/255)**2.2 for j in [0,2,4])+(1,)
    mats.append(m)
models={}
def begin():
    global bm
    bm=bmesh.new()

def node(p):
    return bm.verts.new(p)

def face(c,*vs):
    f=bm.faces.new(vs)
    f.material_index=c
    return f

def spindle(c,a,b,r,s=None,n=12):
    v=Vector(b)-Vector(a)
    transform=Matrix.Translation((Vector(a)+Vector(b))*.5) @ v.to_track_quat('Z','Y').to_matrix().to_4x4()
    result=bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=n,radius1=r,
                                radius2=r if s is None else s,depth=v.length,matrix=transform)
    for vert in result['verts']:
        for f in vert.link_faces:
            f.material_index=c

def beam(c,p,size,a=0,bevel=0):
    matrix=Matrix.Translation(p) @ Matrix.Rotation(a,4,'Z') @ Matrix.Diagonal((*size,1))
    verts=bmesh.ops.create_cube(bm,size=1,matrix=matrix)['verts']
    for v in verts:
        for f in v.link_faces:
            f.material_index=c
    if bevel:
        bmesh.ops.bevel(bm,geom=list({e for v in verts for e in v.link_edges}),offset=bevel,segments=1,affect='EDGES')

def cylinder(c,z,h,r,s=None,n=24):
    spindle(c,(0,0,z),(0,0,z+h),r,s,n)

def radial(a,r,z):
    return Vector((r*sin(a),-r*cos(a),z))

def bake(name):
    mesh=bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    for m in mats:
        mesh.materials.append(m)
    assert not mesh.validate()
    mesh.calc_loop_triangles()
    coords=[round(x*1000) for v in mesh.vertices for x in (v.co.x,v.co.z,-v.co.y)]
    faces=[x for f in mesh.loop_triangles for x in (*f.vertices,f.material_index)]
    models[name]=[coords,faces]
    print(name,len(mesh.vertices),'vertices',len(faces)//4,'triangles')

# The upper gallery overhangs the narrow, walkable foundation.
begin()
for c,z,h,r,s in [
    (0,0,.13,1.9,1.9),(13,.13,.21,1.86,1.74),(6,.34,2.42,1.67,1.53),
    (3,.35,.1,1.72,1.72),(2,2.48,.26,1.64,2),(0,2.74,.15,2.07,2.07),
    (4,2.89,.055,2.08,2.08),(7,2.93,.52,1.66,1.66),(4,3.45,.1,1.85,1.85)]:
    cylinder(c,z,h,r,s)
for j in range(12):
    a=j*TAU/12
    entry=j==0
    # Inset windows, brass mullions and corbel brackets
    beam(2,radial(a,1.594,1.47),(.76,.15,1.58),a,.06)
    beam(7,radial(a,1.69,1.48),(.61,.06,1.34),a)
    beam(15,radial(a,1.73,1.48),(.48,.04,1.12),a)
    beam(1,radial(a,1.77,1.48),(.055,.055,1.17),a)
    beam(1,radial(a,1.77,1.62),(.55,.05,.07),a)
    for z in [.83,2.12]:
        beam(3,radial(a,1.73,z),(.79,.22,.11),a,.022)
    if entry:
        for k in range(-3,4):
            beam(2+k%2,(k*.107,-1.78,.92),(.103,.075,1.21))
        for z in [.55,1.42]:
            beam(1,(0,-1.838,z),(.83,.05,.1))
        spindle(5,(.22,-1.86,1),(.22,-1.95,1),.06)
    q=a+TAU/24
    spindle(2,radial(q,1.71,.39),radial(q,1.57,2.58),.075,n=6)
    spindle(1,radial(q,1.58,1.98),radial(q,1.96,2.72),.065,n=6)
    for k in range(2):
        u=a+k*TAU/24
        spindle(3,radial(u,1.99,2.93),radial(u,1.99,3.34),.034,n=6)
        spindle(4,radial(u,1.99,3.34),radial(u+TAU/24,1.99,3.34),.041,n=6)
    beam(15,radial(a,1.65,3.2),(.54,.06,.26),a)
# Patinated copper roof with gilded meridians
for j in range(7):
    u,v=j*math.pi/15,(j+1)*math.pi/15
    cylinder([7,8,8,9,8,9,9][j],3.54+1.72*sin(u),1.72*(sin(v)-sin(u)),1.8*cos(u)+.04,1.8*cos(v))
    for k in range(12):
        a=k*TAU/12
        spindle(4,radial(a,1.8*cos(u)+.035,3.57+1.72*sin(u)),
                  radial(a,1.8*cos(v)+.035,3.57+1.72*sin(v)),.033,n=5)
cylinder(4,5.19,.22,.34,.17)
cylinder(1,5.37,.73,.05,.028,8)
cylinder(5,5.96,.21,.17,0,8)
for d in [-1,1]:
    spindle(4,(0,0,5.72),(d*.48,0,5.72),.025,n=6)
spindle(4,(-.37,0,5.72),(-.65,0,5.72),.13,0,6)
a=.79
def scope(s):
    return radial(a,s,3.56+s*.47)
for c,x,y,r in [(1,1.12,1.84,.4),(4,1.71,1.91,.435),(0,1.91,2.95,.345),(3,2.38,2.48,.38),
                (4,2.86,3.23,.45),(5,3.18,3.26,.48),(0,3.26,3.31,.386),(16,3.31,3.34,.316)]:
    spindle(c,scope(x),scope(y),r,n=16)
bake('observatory')

begin()
# Clinker hull with curved gunwales, thwarts, bowsprit, sail and rigging.
def hull(t,side,height):
    return Vector((side*(.79-.64*t*t)*(.76+.24*height),t*1.76,-.24+height*.7+.19*t*t))
for s in [-1,1]:
    for j in range(12):
        u,v=j/6-1,(j+1)/6-1
        for k,c in enumerate([7,8,11,5]):
            h0,h1=k*.25,(k+1)*.25
            face(c,node(hull(u,s,h0)),node(hull(u,s,h1)),node(hull(v,s,h1)),node(hull(v,s,h0)))
        spindle(2,hull(u,s,1),hull(v,s,1),.065,n=6)
    for k in range(4):
        face(2,node(hull(s,-1,k/4)),node(hull(s,-1,(k+1)/4)),node(hull(s,1,(k+1)/4)),node(hull(s,1,k/4)))
for k in range(-6,7):
    beam(2+k%2,(0,k*.24,.025),(1.27-.026*k*k,.235,.06))
for y in [-.86,.79]:
    beam(3,(0,y,.38),(1.26,.31,.105),bevel=.03)
spindle(2,(0,.3,.07),(0,.3,3.22),.072,.044,9)
spindle(3,(0,-1.33,.88),(0,.44,.88),.039,n=6)
spindle(1,(0,1.74,.64),(0,.3,3.15),.014,n=5)
spindle(1,(0,-1.74,.64),(0,.3,3.15),.014,n=5)
face(11,node((0,.3,3.19)),node((0,.3,2.86)),node((.11,1.17,3.05)))
def sail(t,h):
    return node((.52*sin(math.pi*t)*(1-h),.27-1.59*t*(1-h),.94+2.01*h+.08*t))
for j in range(6):
    for k in range(5):
        u,v=j/6,(j+1)/6
        a,b=k/5,(k+1)/5
        if k==4:
            face(6,sail(u,a),sail(v,a),sail(0,b))
        else:
            face(12 if k==0 else 6 if j%2 else 14,sail(u,a),sail(v,a),sail(v,b),sail(u,b))
beam(2,(.52,-.48,.74),(.24,.24,.42))
beam(15,(.52,-.48,.74),(.255,.255,.3))
spindle(1,(.52,-.48,.94),(.52,-.48,1.06),.22,.045,4)
bake('sloop')
# Front elevation in model XY, depth towards viewer. The compass emblem is
# sized from the img2threejs reference study at a unit bezel radius.
def panel(c, contour, front, back):
    a=[node((x,-front,y)) for x,y in contour]
    b=[node((x,-back,y)) for x,y in contour]
    face(c,*a)
    face(c,*reversed(b))
    for j in range(len(a)):
        face(c,a[j-1],a[j],b[j],b[j-1])

def jewel(x,y,r,d,c):
    points=[node((x+r*cos(i*TAU/4),-d,y+r*sin(i*TAU/4))) for i in range(4)]
    tip=node((x,-d-r*.56,y))
    for i in range(4):
        face(c[i],points[i],points[(i+1)%4],tip)

begin()
def bezel(c,r1,r2,d1,d2):
    spindle(c,(0,-d1,0),(0,-d2,0),r1,r2,48)
bezel(2,.925,1,-.14,-.065)
bezel(3,1,1,-.065,.025)
bezel(4,1,.93,.025,.102)
bezel(5,.93,.89,.102,.116)
bezel(2,.89,.87,.116,.121)
bezel(18,.87,.87,.121,.125)
bezel(4,.82,.80,.125,.154)
bezel(19,.774,.771,.154,.164)
for j in range(4):
    a=j*TAU/4
    def ray(x,y,d):
        return node((x*cos(a)-y*sin(a),-d,y*cos(a)+x*sin(a)))
    root=ray(0,0,.174)
    point=ray(.735,0,.18)
    ridge=ray(.235,0,.294)
    for sign in (-1,1):
        end=ray(.175,.175*sign,.174)
        face(5 if (j+sign)%3==0 or sign>0 else 4,point,end,ridge)
        face(3,root,ridge,end)
        face(2,point,root,end)
    jewel(.475*cos(a)-.4*sin(a),.475*sin(a)+.4*cos(a),.105,.167,[5,4,3,4])
jewel(0,0,.235,.241,[5,4,3,4])
jewel(0,0,.172,.306,[10,20,8,16])
for side in [-1,1]:
    # Mirrored swept feather profiles, with a crease along each vane.
    for tier in range(3):
        rows=[]
        for i in range(9):
            t=i/8
            x=.71+t*(.62+.13*sin(t*2.82)+(.10 if tier==1 else 0))
            y=.2-.201*tier+t*(.99-.064*tier)-.14*sin(t*math.pi)
            h=.014+.212*sin(t*math.pi)**.73*(1-.14*tier)
            z=.054*tier
            rows.append([node((side*(x+u*h),-z+(.09 if u else -.032),y-u*h*.65)) for u in [-1,0,1]])
            if i:
                a,b=rows[i-1],rows[i]
                face(5 if i>6 else 4,a[0],b[0],b[1],a[1])
                face(3 if i<6 else 4,a[1],b[1],b[2],a[2])
                face(2,a[2],b[2],b[0],a[0])
    def tail(x,y):
        return (side*(x+.28*y),-y)
    panel(11,[tail(x,y) for x,y in [(-.27,.72),(.26,.72),(.32,1.68),(0,1.54),(-.31,1.78)]],-.099,-.145)
    for i in range(11):
        x=-.248+i*.049
        panel(21,[tail(x,.84),tail(x+.014,.84),tail(x+.014,1.51+abs(x)*.53),tail(x,1.51+abs(x)*.53)],-.09,-.098)
    panel(4,[tail(-.304,1.43),tail(.29,1.295),tail(.305,1.4),tail(-.302,1.54)],-.073,-.089)
bake('compass')

# The vaulted gate replaces the east arena column. Each stone is a tapered
# voussoir. Caps, plinths and recessed doors share the same entrance pivot.
begin()
for s in [-1,1]:
    for j in range(5):
        beam(22+j%2,(s*1.41,0,.18+j*.34),(.64,.81,.326),bevel=.035)
    for z in [.16,1.61]:
        beam(0,(s*1.41,0,z),(.87,.97,.28),bevel=.04)
        beam(4,(s*1.41,0,z+.11),(.91,.99,.068))
    beam(7,(s*1.4,-.43,.91),(.32,.08,1.16))
    jewel(s*1.4,.91,.205,.49,[5,4,3,4])
    jewel(s*1.4,.91,.115,.57,[6,24,25,24])
    for y in [.44,1.37]:
        beam(4,(s*1.4,-.482,y),(.34,.047,.083))
for i in range(13):
    a=i*math.pi/13+.006
    b=(i+1)*math.pi/13-.006
    key=i==6
    r=1.98 if key else 1.78
    def arc(angle,r):
        return (cos(angle)*r,1.74+sin(angle)*r)
    panel(4 if key else 22+i%2,[arc(a,1.07),arc(a,r),arc(b,r),arc(b,1.07)],.53 if key else .4,-.4)
    panel(0,[arc(a,1.12),arc(a,1.63),arc(b,1.63),arc(b,1.12)],.54 if key else .412,.39)
    x,z=arc((a+b)*.5,1.392)
    jewel(x,z,.093 if not key else .235,.56 if key else .429,[6,24,25,24])
    panel(4,[arc(a,1.14),arc(a,1.19),arc(b,1.19),arc(b,1.14)],.557,.394)
for i in range(3):
    beam(23-i%2,(0,-.21-i*.25,.077-i*.02),(2.29,.96,.145),bevel=.04)
for s in [-1,1]:
    beam(0,(s*1.71,-.57,.81),(.23,.38,.16))
    spindle(4,(s*1.71,-.65,.85),(s*1.71,-.65,1.05),.105,.22)
    spindle(15,(s*1.71,-.65,1.05),(s*1.71,-.65,1.41),.18,.09,6)
    spindle(0,(s*1.71,-.65,1.41),(s*1.71,-.65,1.68),.24,.02,6)
bake('gate')


out=Path(__file__).resolve().parents[1]/'src/scene/LandmarkData.js'
out.write_text('// Generated by scripts/bake-landmarks.py\nexport const pigments='+json.dumps(palette)+';\n'
               +'export const landmarks='+json.dumps(models,separators=(',',':'))+';\n')
