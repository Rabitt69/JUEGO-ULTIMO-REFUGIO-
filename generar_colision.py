#!/usr/bin/env python3
"""Genera js/config/collisionData.js a partir de los GLB de fábrica y metro.

Uso (desde la carpeta ULTIMO_REFUGIO):   python3 tools/generar_colision.py
Requiere Python 3 con numpy y scipy.

Qué hace: lee los triángulos de cada mapa, les aplica la escala/rotación/posición de js/config/maps.js,
y marca como sólida cada celda de 0,2 m que contenga geometría entre 0,45 m y 1,70 m sobre el suelo local
(paredes, maquinaria, columnas, el tren). En el metro, además, se bloquean los fosos de las vías (suelo a más de
0,5 m por debajo del andén) para que nadie caiga donde ya no puede volver a subir.
Si cambias la posición, escala o rotación de un mapa en maps.js, actualiza MAPS aquí y vuelve a ejecutarlo.
Después comprueba que los puntos de config/spawnPoints.js y los coleccionables sigan en suelo libre.
"""
import os,sys,glob,math,json,base64,textwrap
import numpy as np
from scipy import ndimage as ndi
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import struct
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(path):
    d=open(path,'rb').read()
    jl=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+jl]); bo=20+jl+8
    return j,d,bo
def acc(j,d,bo,i):
    A=j['accessors'][i]; bv=j['bufferViews'][A['bufferView']]
    n=NC[A['type']]; dt=np.dtype(CT[A['componentType']]); cnt=A['count']
    off=bo+bv.get('byteOffset',0)+A.get('byteOffset',0)
    stride=bv.get('byteStride',n*dt.itemsize)
    if stride==n*dt.itemsize:
        return np.frombuffer(d,dtype=dt,count=cnt*n,offset=off).reshape(cnt,n)
    raw=np.frombuffer(d,dtype=np.uint8,count=stride*cnt,offset=off).reshape(cnt,stride)[:,:n*dt.itemsize]
    return np.ascontiguousarray(raw).view(dt).reshape(cnt,n)
def nodemat(n):
    if 'matrix' in n: return np.array(n['matrix'],dtype=np.float64).reshape(4,4).T
    T=np.eye(4);S=np.eye(4);R=np.eye(4)
    if 'translation' in n: T[:3,3]=n['translation']
    if 'scale' in n: S[0,0],S[1,1],S[2,2]=n['scale']
    if 'rotation' in n:
        x,y,z,w=n['rotation']
        R[:3,:3]=[[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]
    return T@R@S
def triangles(path):
    """yield (nodeName, tris[N,3,3] en coords de la escena glTF)"""
    j,d,bo=load(path)
    out=[]
    def walk(ni,P):
        n=j['nodes'][ni]; M=P@nodemat(n)
        if 'mesh' in n:
            for p in j['meshes'][n['mesh']]['primitives']:
                if p.get('mode',4)!=4: continue
                pos=acc(j,d,bo,p['attributes']['POSITION']).astype(np.float64)
                idx=acc(j,d,bo,p['indices']).astype(np.int64).ravel() if 'indices' in p else np.arange(len(pos))
                w=(np.c_[pos,np.ones(len(pos))]@M.T)[:,:3]
                out.append((n.get('name',''),w[idx].reshape(-1,3,3)))
        for c in n.get('children',[]): walk(c,M)
    for r in j['scenes'][0]['nodes']: walk(r,np.eye(4))
    return out

R=os.path.join(ROOT,'assets','models','environments')
CELL=0.2
MAPS={
 'factory':dict(file='old_factory_free.glb',scale=1.35,rotY=0,pos=(0,0,0),groundY=0.0,flat=True,
                bounds=(-5.75,5.75,-31.1,10.4),floorNames=[]),
 'metro':dict(file='abandoned_metro_station_backrooms_subway.glb',scale=1.0,rotY=0.0,pos=(-1.94,0,0),groundY=-1.2,flat=False,
                bounds=(-6.1,6.1,-109,10),floorNames=['Object_26','Object_33','Object_4']),
}
LO,HI=0.45,1.70
def to_game(P,m):
    c,s=math.cos(m['rotY']),math.sin(m['rotY'])
    x=P[...,0]*m['scale'];y=P[...,1]*m['scale'];z=P[...,2]*m['scale']
    X=c*x+s*z; Z=-s*x+c*z
    return np.stack([X+m['pos'][0],y+m['pos'][1],Z+m['pos'][2]],-1)
def sample_tris(T,step=0.1):
    """T[N,3,3] -> puntos Mx3 sobre la superficie"""
    a,b,c=T[:,0],T[:,1],T[:,2]
    e=np.maximum.reduce([np.linalg.norm(b-a,axis=1),np.linalg.norm(c-b,axis=1),np.linalg.norm(a-c,axis=1)])
    n=np.maximum(1,np.ceil(e/step).astype(int)); n=np.minimum(n,400)
    pts=[]
    for k in np.unique(n):
        sel=np.where(n==k)[0]
        # coords baricéntricas de una malla k
        u,v=np.meshgrid(np.arange(k+1),np.arange(k+1)); mk=(u+v)<=k
        uu=(u[mk]/k);vv=(v[mk]/k)
        w=1-uu-vv
        A=a[sel][:,None,:];B=b[sel][:,None,:];C=c[sel][:,None,:]
        P=A*w[None,:,None]+B*uu[None,:,None]+C*vv[None,:,None]
        pts.append(P.reshape(-1,3))
    return np.concatenate(pts)
def build(name):
    m=MAPS[name]
    T=triangles(R+'/'+m['file'])
    G=[(n,to_game(t,m)) for n,t in T]
    minX,maxX,minZ,maxZ=m['bounds']; mg=1.5
    x0=minX-mg;z0=minZ-mg
    cols=int(math.ceil((maxX-minX+2*mg)/CELL)); rows=int(math.ceil((maxZ-minZ+2*mg)/CELL))
    # --- suelo (replica getMapGroundHeight del juego: rayos hacia abajo en celdas de 0.5 m, impactos y<=0.55 con cara hacia arriba)
    floor=np.full((rows,cols),m['groundY'],dtype=np.float32)
    if not m['flat']:
        fl=np.full((rows,cols),-np.inf,dtype=np.float32)
        for n,t in G:
            if n not in m['floorNames']: continue
            nrm=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]); nl=np.linalg.norm(nrm,axis=1)+1e-12
            up=np.abs(nrm[:,1])/nl>0.55
            S=sample_tris(t[up],0.1); S=S[S[:,1]<=0.55]
            ci=np.floor((S[:,0]-x0)/CELL).astype(int); ri=np.floor((S[:,2]-z0)/CELL).astype(int)
            ok=(ci>=0)&(ci<cols)&(ri>=0)&(ri<rows)
            np.maximum.at(fl,(ri[ok],ci[ok]),S[ok,1].astype(np.float32))
        has=np.isfinite(fl)
        floor=np.where(has,fl,m['groundY']).astype(np.float32)
        print(name,'celdas con suelo',has.mean().round(3),'alturas suelo únicas',np.unique(np.round(floor[has],1))[:20])
    # --- bloqueo
    block=np.zeros((rows,cols),dtype=bool)
    for n,t in G:
        S=sample_tris(t,0.1)
        ci=np.floor((S[:,0]-x0)/CELL).astype(int); ri=np.floor((S[:,2]-z0)/CELL).astype(int)
        ok=(ci>=0)&(ci<cols)&(ri>=0)&(ri<rows)
        S=S[ok];ci=ci[ok];ri=ri[ok]
        f=floor[ri,ci]
        inslab=(S[:,1]>f+LO)&(S[:,1]<f+HI)
        block[ri[inslab],ci[inslab]]=True
    return dict(name=name,m=m,x0=x0,z0=z0,cols=cols,rows=rows,block=block,floor=floor)

def export():
    out={}
    for nm in ('factory','metro'):
        r=build(nm); m=r['m']; b=r['block']; f=r['floor']
        if nm=='metro':
            pit=f<-0.5
            lab,n=ndi.label(pit); sizes=ndi.sum(pit,lab,range(1,n+1))
            b|=np.isin(lab,[i+1 for i,s in enumerate(sizes) if s*CELL*CELL>=1.5])
        out[nm]=dict(x0=round(r['x0'],3),z0=round(r['z0'],3),cols=r['cols'],rows=r['rows'],bounds=m['bounds'],
                     data=base64.b64encode(np.packbits(b.astype(np.uint8).ravel()).tobytes()).decode())
        print(nm,r['cols'],'x',r['rows'],'celdas; sólido',round(float(b.mean())*100,1),'%')
    L=["// ===== CONFIGURACIÓN · COLISIÓN DE LOS MAPAS GLB (GENERADO por tools/generar_colision.py) =====",
       "// Cuadrícula de bloqueo de 0,2 m por mapa, calculada a partir de la geometría real de cada GLB",
       "// (paredes, maquinaria, columnas, el tren y los fosos de las vías), ya con la escala, rotación y posición del mapa.",
       "// Un 1 = celda ocupada por algo sólido entre 0,45 m y 1,70 m sobre el suelo local. Los bits van empaquetados",
       "// por filas (z creciente) y de izquierda a derecha (x creciente); `data` está en base64.",
       "export const COLLISION_DATA = {"]
    for idx,nm in ((1,'factory'),(2,'metro')):
        e=out[nm]; bd=e['bounds']
        L.append(f"  {idx}: {{ // {nm}")
        L.append(f"    x0: {e['x0']}, z0: {e['z0']}, cell: {CELL}, cols: {e['cols']}, rows: {e['rows']},")
        L.append(f"    bounds: {{ minX: {bd[0]}, maxX: {bd[1]}, minZ: {bd[2]}, maxZ: {bd[3]} }},")
        L.append("    data:")
        ch=textwrap.wrap(e['data'],100)
        for i,c in enumerate(ch): L.append(f"      '{c}'"+(" +" if i<len(ch)-1 else ","))
        L.append("  },")
    L.append("};")
    dest=os.path.join(ROOT,'js','config','collisionData.js')
    open(dest,'w',encoding='utf-8').write('\n'.join(L)+'\n'); print('escrito',dest)
if __name__=='__main__':
    export()
