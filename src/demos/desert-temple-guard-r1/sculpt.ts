import * as THREE from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

type Point = [number, number, number]
type Ring = [number, number, number, number, number]
const unit = 1.8 / 1207
const xyz = ([x, y, z]: Point) => new THREE.Vector3(x - 614, 1239 - y, z)
const mix = THREE.MathUtils.lerp
const tau = Math.PI * 2

export function sculptTempleGuard(level: number): THREE.Group {
  const root = new THREE.Group()
  root.name = 'TempleGuard'
  const body = new THREE.Group()
  body.scale.setScalar(unit)
  root.add(body)

  const material = (color: number, roughness: number, metalness = 0) =>
    new THREE.MeshPhysicalMaterial({color, roughness, metalness, side: THREE.DoubleSide})
  const cream = material(0xcbb79a, .88)
  const hem = material(0xe0cbae, .82)
  const coatCloth = level>=3 ? material(0x79624b, .91) : cream
  const lining = material(0x231c19, .9)
  const leather = material(0x89502e, .62)
  const guardLeather = level>=3 ? material(0x552a11,.64) : leather
  const edging = material(0x503019, .65)
  const gold = material(0xc19345, .32, .52)
  const brass = material(0x9a6629, .42, .46)
  const dark = material(0x262321, .92)
  const glove = material(0x39322b, .75)
  const boot = material(0x493022, .52)
  const iron = material(0xa19885, .36, .54)

  const parts: THREE.Group[] = []
  function part(id: string, pivot: Point, parent = body) {
    const group = new THREE.Group()
    group.name = id
    group.userData.componentId = id
    group.position.copy(xyz(pivot))
    if (parent !== body) {
      parent.updateWorldMatrix(true, false)
      const point = xyz(pivot).multiplyScalar(unit)
      group.position.copy(parent.worldToLocal(point))
    }
    parent.add(group)
    parts.push(group)
    return group
  }
  function mesh(parent: THREE.Group, geom: THREE.BufferGeometry, mat: THREE.Material) {
    parent.updateWorldMatrix(true, false)
    const origin = parent.getWorldPosition(new THREE.Vector3()).divideScalar(unit)
    geom.translate(-origin.x, -origin.y, -origin.z)
    const result = new THREE.Mesh(geom, mat)
    result.name = parent.name + '-surface-' + parent.children.length
    result.userData.componentId = parent.name
    result.userData.explodeWithParent = true
    parent.add(result)
    return result
  }
  function grid(parent: THREE.Group, mat: THREE.Material, rows: number, cols: number,
                sample: (v: number, u: number) => Point, reverse = false, thickness = 0, depthOnly = false, backCap = false) {
    const p: number[] = [], uv: number[] = [], faces: number[] = []
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= cols; i++) {
        p.push(...xyz(sample(j / rows, i / cols)).toArray())
        uv.push(i / cols, j / rows)
        if (j && i) {
          const c = j * (cols + 1) + i, a = c - cols - 2
          faces.push(...(reverse ? [a, c, a+1, a, c-1,c] : [a,a+1,c,a,c,c-1]))
        }
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(faces)
    g.computeVertexNormals()
    const smoothSeam = (offset: number) => {
    const normals = g.getAttribute('normal')
    for (let j = 0; j <= rows; j++) {
      const a = j * (cols + 1)+offset, b = a + cols
      if (p.slice(a*3,a*3+3).every((value, axis) => Math.abs(value-p[b*3+axis])<.0001)) {
        const n = new THREE.Vector3().fromBufferAttribute(normals,a)
        n.add(new THREE.Vector3().fromBufferAttribute(normals,b)).normalize()
        normals.setXYZ(a,n.x,n.y,n.z)
        normals.setXYZ(b,n.x,n.y,n.z)
      }
    }
    }
    smoothSeam(0)
    if (thickness > 0) {
      const normals = g.getAttribute("normal")
      const last=p.length/3
      for(let i=0;i<last;i++) {
        const n=new THREE.Vector3().fromBufferAttribute(normals,i)
        if (depthOnly) n.set(0,0,1)
        const [x,y,z]=p.slice(i*3,i*3+3)
        if(backCap) {
          const v=Math.floor(i/(cols+1))/rows
          p.push(x*.973,1086+(y-1086)*.973,z+thickness*v)
        } else {
          p.push(x-thickness*n.x,y-thickness*n.y,z-thickness*n.z)
        }
        uv.push(uv[i*2],uv[i*2+1])
      }
      const original=faces.length
      for(let i=0;i<original;i+=3) faces.push(faces[i]+last,faces[i+2]+last,faces[i+1]+last)
      function wall(a:number,b:number) {
        if(reverse) [a,b]=[b,a]
        faces.push(a,a+last,b,b,a+last,b+last)
      }
      const stride=cols+1
      for(let i=0;i<cols;i++) {
        wall(i,i+1)
        if(!backCap) wall(rows*stride+i+1,rows*stride+i)
      }
      if (backCap) {
        for (let sheet=0;sheet<2;sheet++) {
          const start=rows*stride+sheet*last, pole=p.length/3
          p.push(0,1239-153,-102+sheet*thickness)
          uv.push(.5,1)
          for(let i=0;i<cols;i++) {
            const a=start+i,b=a+1
            faces.push(...(sheet===0?[a,b,pole]:[a,pole,b]))
          }
        }
      }
      const periodic=p.slice(0,3).every((value,axis)=>Math.abs(value-p[cols*3+axis])<.001)
      if(!periodic) for(let i=0;i<rows;i++) {
        wall((i+1)*stride,i*stride)
        wall(i*stride+cols,(i+1)*stride+cols)
      }
      g.setAttribute('position',new THREE.Float32BufferAttribute(p,3))
      g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
      g.setIndex(faces)
      g.deleteAttribute("normal")
      g.computeVertexNormals()
      smoothSeam(0)
      smoothSeam(last)
    }
    return mesh(parent, g, mat)
  }
  function loft(parent: THREE.Group, mat: THREE.Material, rings: Ring[], fold = 0) {
    const path = new THREE.CatmullRomCurve3(rings.map(([x,y,z]) => new THREE.Vector3(x,y,z)), false, 'catmullrom', .38)
    const widths = new THREE.CatmullRomCurve3(rings.map(r => new THREE.Vector3(r[3], r[4], 0)), false, 'catmullrom', .35)
    const profile = (v: number, u: number): Point => {
      const center = path.getPoint(v), size = widths.getPoint(v)
      const a = tau * u, k = 1 + fold * Math.sin(v * 63 + Math.sin(3*a)*1.5) * Math.sin(Math.PI*v)
      return [center.x + Math.sin(a)*Math.max(.15,size.x)*k, center.y, center.z + Math.cos(a)*Math.max(.15,size.y)*k]
    }
    grid(parent,mat,rings.length*5,40,profile,true)
    return profile
  }
  function sphere(parent: THREE.Group, mat: THREE.Material, pos: Point, radius: Point, yaw = 0) {
    const g = new THREE.SphereGeometry(1, 36, 24)
    g.scale(...radius)
    g.rotateY(yaw)
    g.translate(...xyz(pos).toArray())
    return mesh(parent,g,mat)
  }
  function tube(parent: THREE.Group, mat: THREE.Material, ps: Point[], r: number, closed = false) {
    const path = new THREE.CatmullRomCurve3(ps.map(xyz), closed)
    const geometry = new THREE.TubeGeometry(path, Math.max(6, ps.length * 4), r, 7, closed)
    return mesh(parent, geometry, mat)
  }
  function panel(parent: THREE.Group, mat: THREE.Material, outline: Point[], bulge: Point, thickness = 2) {
    const path = new THREE.CatmullRomCurve3(outline.map(p=>new THREE.Vector3(...p)), true, 'catmullrom', .2)
    const area=outline.reduce((sum,p,i)=>{
      const n=outline[(i+1)%outline.length]
      return sum+p[0]*n[1]-n[0]*p[1]
    },0)
    const small = Math.max(...outline.map(p=>p[1]))-Math.min(...outline.map(p=>p[1]))<24
    return grid(parent,mat,small?4:14,small?16:56,(v,u)=>{
      const p=path.getPoint(u), t=Math.max(v,.002)
      return [mix(bulge[0],p.x,t),mix(bulge[1],p.y,t),mix(bulge[2],p.z,t*t)]
    },area<0,thickness,true)
  }

  const vest = part('vest',[614,510,0])
  loft(vest,leather,[[614,277,-6,1,1],[614,293,-7,110,55],[614,330,-3,131,73],[614,385,0,128,84],[614,468,0,111,73],[614,551,0,103,66],[614,577,0,88,59],[614,588,0,1,1]],.015)
  const inset = part('inset',[614,399,75],vest)
  panel(inset, cream, [[544,331,69],[689,331,69],[682,432,71],[675,548,57],[556,548,59],[551,432,71]], [615,426,92])
  const trousers = part('trousers',[614,631,0],vest)
  loft(trousers,dark,[[614,578,-5,3,3],[614,611,-5,100,64],[614,667,0,115,74],[614,715,0,87,65],[614,748,0,4,8]],.03)
  const belt = part('belt',[614,551,0],vest)
  loft(belt,edging,[[614,541,0,107,68],[614,545,0,115,74],[614,566,0,117,74],[614,576,0,108,69]])
  const buckle = part('buckle',[611,556,77],belt)
  sphere(buckle,iron,[611,556,78],[34,25,11])
  sphere(buckle,lining,[611,556,87],[26,18,6])
  const coat = part('coat',[614,567,-67],belt)
  grid(coat,coatCloth,43,66,(v,u)=>{
    const a=(u-.5)*Math.PI*1.32
    const width=mix(106,192,v)
    const hemY=982 - 117*Math.pow(Math.abs(2*u-1),1.65) + 9*(u-.5)
    const y=mix(568,hemY,v)
    const fold=(8*Math.sin(u*31+v*2)+4*Math.sin(u*61-v*3))*v
    return [614+Math.sin(a)*width+18*v*v, y, -Math.cos(a)*(75+41*v)+fold-28*v]
  },false,2.8)

  const hood = part('hood',[614,239,0],vest)
  const mouth: Point[] = [[614,86,105],[662,90,101],[697,106,90],[709,154,78],[721,224,62],[698,252,52],[652,270,57],[574,271,58],[526,251,51],[511,221,63],[521,153,79],[531,108,93],[565,89,103]]
  const hole: Point[] = [[614,91,100],[655,93,95],[675,106,85],[672,153,82],[656,217,77],[647,250,71],[646,263,68],[575,264,69],[568,235,75],[556,204,80],[552,150,85],[552,111,92],[568,95,95]]
  const curve = (pts: Point[]) => new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)),true,'catmullrom',.37)
  const lip=curve(mouth), inside=curve(hole)
  grid(hood, cream, 10, 96, (v,u)=>{
    const a=inside.getPoint(u),b=lip.getPoint(u)
    return [mix(a.x,b.x,v),mix(a.y,b.y,v),mix(a.z,b.z,v)+5*Math.sin(v*Math.PI)]
  },false,1.8,true)
  const hoodSurface = (v:number,u:number):Point => {
    const p=lip.getPoint(u), a=v*.974*Math.PI/2, k=Math.cos(a)
    const crown=Math.pow(Math.max(0,(177-p.y)/91),2)
    return [mix(614,p.x,k),mix(153,p.y,k)-68*Math.sin(Math.PI*v)*crown,p.z*k-102*Math.sin(a)]
  }
  grid(hood,cream,28,96,hoodSurface,false,2.2,false,true)
  const liner = part('hood-lining',[613,172,0],hood)
  sphere(liner,lining,[613,166,2],[70,113,70])
  loft(liner,lining,[[614,168,0,27,42],[614,197,0,42,50],[614,244,0,57,57],[614,282,0,57,53],[614,299,0,2,2]])
  const wrap = part('wrap',[614,268,10],vest)
  const scarfSurface = (v:number,u:number):Point => {
    const angle=u*tau, f=Math.cos(angle), side=Math.sin(angle)
    const x=614+side*(mix(89,167,v)+9*v*Math.sin(angle))
    const y=mix(246+23*Math.max(0,f),279+113*Math.pow(Math.max(0,f),1.28)-9*v*Math.abs(side)+29*Math.max(0,-f),v)
    const z=f*mix(67,109,v)+9*Math.sin(v*11+side*.6)*Math.sin(Math.PI*v)
    return [x,y,z]
  }
  grid(wrap,cream,27,84,scarfSurface,true,2.0)
  const mask = part('mask',[613,138,75],hood)
  const contour: Point[]=[[612,93,88],[640,91,79],[657,102,71],[662,128,68],[654,160,72],[641,182,80],[612,196,89],[584,182,81],[566,158,73],[561,128,70],[565,105,72],[585,91,82]]
  const faceDepth = (x:number,y:number) => {
    const flank=Math.min(1,Math.abs(x-612)/53)
    return 101-31*flank*flank-6*Math.pow((y-143)/55,2)+9*Math.exp(-Math.pow((x-612)/12,2)-Math.pow((y-144)/24,2))
  }
  if (level < 2) {
    panel(mask,gold,contour,[612,139,107],5)
  } else {
    const outline = new THREE.Shape()
    const trace = (target:THREE.Path, knots:Point[], steps:number, hole=false) => {
      const loop=curve(knots)
      const points=Array.from({length:steps},(_,i)=>{
        const p=loop.getPoint(i/steps)
        return new THREE.Vector2(p.x-614,1239-p.y)
      })
      if (THREE.ShapeUtils.isClockWise(points)===hole) points.reverse()
      target.setFromPoints(points)
      target.closePath()
    }
    trace(outline,contour,84)
    for (const sign of [-1,1]) {
      const p=(x:number,y:number):Point=>[612+sign*x,y,0]
      const sockets = [
        [p(25,104),p(34,117),p(34,126),p(27,130),p(16,127),p(17,118)],
        [p(29,139),p(34,141),p(31,159),p(25,173),p(16,181),p(19,171),p(24,157)],
        [p(9,151),p(14,154),p(11,162),p(5,173),p(7,159)],
      ]
      for(const socket of sockets) {
        const aperture=new THREE.Path()
        trace(aperture,socket,28,true)
        outline.holes.push(aperture)
      }
    }
    const flat=new THREE.ExtrudeGeometry(outline,{depth:4,bevelEnabled:false})
    const vertices=flat.getAttribute('position')
    const originalNormals=flat.getAttribute('normal')
    const sculpted: number[] = [], normals: number[] = []
    const emit=(p:THREE.Vector3,n:THREE.Vector3) => {
      const x=p.x+614,y=1239-p.y
      const dx=(faceDepth(x+.08,y)-faceDepth(x-.08,y))/.16
      const dy=(faceDepth(x,y-.08)-faceDepth(x,y+.08))/.16
      const normal=new THREE.Vector3(n.x-dx*n.z,n.y-dy*n.z,n.z).normalize()
      sculpted.push(p.x,p.y,p.z+faceDepth(x,y)-4)
      normals.push(normal.x,normal.y,normal.z)
    }
    const addTriangle=(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,n:THREE.Vector3,depth:number) => {
      if (!depth) { emit(a,n);emit(b,n);emit(c,n);return }
      const ab=a.clone().lerp(b,.5),bc=b.clone().lerp(c,.5),ca=c.clone().lerp(a,.5)
      addTriangle(a,ab,ca,n,depth-1)
      addTriangle(ab,b,bc,n,depth-1)
      addTriangle(ca,bc,c,n,depth-1)
      addTriangle(ab,bc,ca,n,depth-1)
    }
    for(let i=0;i<vertices.count;i+=3) {
      const n=new THREE.Vector3().fromBufferAttribute(originalNormals,i)
      addTriangle(new THREE.Vector3().fromBufferAttribute(vertices,i),
        new THREE.Vector3().fromBufferAttribute(vertices,i+1),new THREE.Vector3().fromBufferAttribute(vertices,i+2),n,2)
    }
    flat.dispose()
    const face=new THREE.BufferGeometry()
    face.setAttribute('position',new THREE.Float32BufferAttribute(sculpted,3))
    face.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3))
    mesh(mask,face,gold)
  }

  for (const sign of [-1,1]) {
    const side=sign<0?'right':'left'
    const mirrored=(p: Point): Point => [614+(p[0]-614)*sign,p[1]+(sign<0?-5:0),p[2]]
    const arm = (p: Point): Point => {
      const weight = THREE.MathUtils.smoothstep(p[1], 480, 565) * (1 - .46 * THREE.MathUtils.smoothstep(p[1], 583, 651))
      return [p[0] - 26*weight, p[1] + 22*weight + 9*THREE.MathUtils.smoothstep(p[1], 585, 670), p[2]]
    }
    const rings=(rs: Ring[]): Ring[]=>rs.map(([x,y,z,w,d])=>[...mirrored([x,y,z]),w,d])
    const joint = (id:string,p:Point,parent:THREE.Group) => part(id+(sign<0?'-'+side:''),mirrored(p),parent)
    const shoulder=joint('pauldron',[781,330,0],vest)
    const shoulderSurface=loft(shoulder,leather,rings([[753,290,-8,1,5],[753,309,-6,36,62],[769,334,-5,49,68],[782,370,0,51,61],[793,402,0,41,49],[803,418,3,20,31],[803,424,3,2,2]]),.009)
    const sleeve=joint('sleeve',[811,412,0],shoulder)
    loft(sleeve,cream,rings([[799,375,0,24,33],[799,414,0,42,46],[805,439,0,43,48],[815,468,3,45,45],[821,490,10,45,42],[835,520,12,46,41],[837,536,16,37,37],[837,558,16,17,18],[837,563,16,2,2]]),.035)
    const armRings = (rs: Ring[]): Ring[] => rings(rs.map(([x,y,z,w,d])=>[...arm([x,y,z]),w,d]))
    const forearm=joint('bracer',[863,515,17],sleeve)
    const bracerSurface=loft(forearm,guardLeather,armRings([[856,503,13,12,12],[863,520,15,37,38],[879,542,18,38,37],[900,567,24,40,34],[920,587,28,33,27],[931,605,31,21,23],[932,613,31,3,3]]),.016)
    const hand=joint('glove',[930,590,33],forearm)
    loft(hand,glove,armRings([[928,581,30,1,2],[930,590,33,23,23],[940,610,38,28,22],[950,629,38,25,18],[955,642,39,14,14],[955,649,40,3,4]]))
    for(let i=0;i<4;i++) {
      const x=953+i*7, y=625+i*4
      loft(hand,glove,armRings([[x-8,y-8,41-i*4,8,10],[x,y+6,47-i*3,8,9],[x+5,y+22,52-i*2,6,7],[x+3,y+45-i*2,49-i*2,4,5],[x+1,y+50-i*2,47-i*2,.4,.5]]))
    }
    loft(hand,glove,armRings([[913,606,36,4,4],[916,614,45,13,12],[914,634,55,11,9],[919,647,57,5,5],[922,650,55,1,1]]))
    const leg=joint('trouser-leg',[664,677,0],trousers)
    loft(leg,dark,rings([[655,625,-1,10,15],[673,654,-2,58,61],[678,704,-3,63,70],[691,761,0,71,71],[713,817,2,74,68],[727,872,0,70,64],[739,911,0,64,51],[746,933,0,56,45],[746,950,0,37,31],[746,955,0,2,2]]),.02)
    const tasset=joint('tasset',[707,566,64],belt)
    panel(tasset,guardLeather,[[676,564,66],[722,556,50],[742,580,48],[760,626,56],[785,684,51],[753,683,77],[702,676,92],[675,614,84]].map(p=>mirrored(p as Point)),mirrored([720,621,93]),7)
    const shaft=joint('boot',[754,944,0],leg)
    const bootSurface=loft(shaft,boot,rings([[744,930,0,12,21],[746,949,0,44,48],[752,978,0,42,49],[762,1030,1,37,42],[769,1080,0,35,39],[778,1111,2,39,43],[776,1137,4,32,42],[782,1169,7,36,45],[784,1187,7,20,31],[784,1190,7,2,2]]),.024)
    const toe=joint('toe',[785,1150,10],shaft)
    loft(toe,boot,rings([[779,1117,5,2,2],[778,1138,10,30,35],[786,1164,27,40,62],[798,1180,39,50,78],[810,1200,49,64,88],[814,1221,45,65,86],[814,1228,45,54,74],[810,1229,45,1,1]]))
    const sole=joint('sole',[811,1225,43],toe)
    loft(sole,edging,rings([[811,1219,45,62,84],[814,1225,45,66,87],[814,1232,45,66,88],[814,1237,45,63,85],[814,1239,45,1,1]]))
    if(level<1) continue
    const cuffPath=(x:number,y:number,z:number,rx:number,rz:number,slope:number):Point[] =>
      Array.from({length:20},(_,i)=>{const a=i*tau/20; return mirrored([x+rx*Math.sin(a),y-slope*Math.sin(a),z+rz*Math.cos(a)])})
    const boundRim = (group:THREE.Group, surface:(v:number,u:number)=>Point, v:number, radius:number, phase=0) => {
      const edge:Point[] = Array.from({length:32},(_,i)=>surface(v+phase*Math.sin(tau*i/32),i/32))
      tube(group,edging,edge,radius,true)
    }
    for (const v of [.23,.43,.66,.82]) boundRim(forearm,bracerSurface,v,3.1,.040)
    boundRim(shoulder,shoulderSurface,.77,2.3,.029)
    boundRim(shaft,bootSurface,.19,3.1,.068)
    boundRim(shaft,bootSurface,.61,3.4,.063)
    tube(sole,boot,cuffPath(814,1226,45,65,87,0),2.2,true)
    tube(tasset,edging,[[681,572,65],[677,610,84],[702,674,93],[749,680,79],[781,681,53],[760,626,58],[735,568,55]].map(p=>mirrored(p as Point)),2.4,true)
    tube(hand,edging,[[925,599,52],[946,616,57],[958,633,49]].map(p=>mirrored(arm(p as Point))),1.7)
    if(level<2) continue
    const eyelets=joint('boot-eyelets',[757,981,41],shaft)
    const laces=joint('boot-laces',[757,981,45],shaft)
    const eyeletRows: Point[][] = []
    for(let i=0;i<9;i++) {
      const v=.20+i*.052
      const row=[bootSurface(v,.935),bootSurface(v,.065)].map(([x,y,z]):Point=>[x,y,z+1.1])
      eyeletRows.push(row)
      for(const p of row) sphere(eyelets,iron,p,[2.8,2.8,1.8])
      if(i) for(let side=0;side<2;side++) {
        const a=eyeletRows[i-1][side],b=row[1-side]
        const middle=bootSurface(v-.026,0)
        tube(laces,edging,[a,[middle[0],middle[1],middle[2]+3],b],1.9)
      }
    }
    const tiles=joint('tasset-tiles',[720,629,83],tasset)
    const courses: THREE.BufferGeometry[][] = [[],[]]
    const tileShape = new THREE.Shape()
    tileShape.moveTo(-5,-5)
    tileShape.lineTo(5,-5)
    tileShape.lineTo(5,5)
    tileShape.lineTo(-5,5)
    tileShape.closePath()
    for(let j=0;j<4;j++) for(let i=0;i<5;i++) {
      const x=695+11.5*i+4*j,y=621+j*13+i*1.9,z=96-((x-715)/12)**2*1.3
      const tile=new THREE.ExtrudeGeometry(tileShape,{depth:1.2,bevelEnabled:true,bevelThickness:.6,bevelSize:.65,bevelSegments:1})
      tile.rotateZ(-sign*.16)
      tile.rotateY(sign*.12)
      tile.translate(...xyz(mirrored([x,y,z])).toArray())
      courses[(i+j)%4===0?0:1].push(tile)
    }
    for(let i=0;i<courses.length;i++) {
      const course=mergeGeometries(courses[i])
      if (course) mesh(tiles,course,i===0?edging:guardLeather)
      for(const tile of courses[i]) tile.dispose()
    }
    const hook=joint('hooks',[687,552,73],belt)
    const traceHook=(ps:Point[],radius:number)=>tube(hook,iron,ps.map(mirrored),radius)
    traceHook([[703,549,59],[694,548,67],[680,548,74],[666,550,80],[658,555,83],[659,559,84],[666,559,83]],2.35)
    traceHook([[696,563,76],[697,574,79],[696,587,85],[691,598,91],[683,603,95],[676,600,96],[674,594,95],[677,588,93]],2.45)
  }

  if(level>=1) {
    tube(hood,hem,hole.map(([x,y,z])=>[x,y,z+1]),2.9,true)
    tube(hood,edging,Array.from({length:17},(_,i)=>hoodSurface(.19+.018*Math.cos(i*Math.PI/8),(i/16*.24+.88)%1)),2.15)
    tube(hood,hem,Array.from({length:14},(_,i)=>hoodSurface(i/14*.86,0)),1.35)
    tube(wrap,hem,Array.from({length:39},(_,i)=>scarfSurface(.985,i/39)),1.5,true)
    for(const sign of [-1,1]) {
      tube(inset,hem,[[614+sign*64,361,75],[614+sign*64,421,80],[614+sign*60,493,76],[614+sign*58,542,68]],2)
    }
  }
  if(level>=2) {
    const rim=part('mask-rim',[612,140,84],mask)
    tube(rim,brass,contour.map(([x,y])=>[x,y,faceDepth(x,y)-1]),2.5,true)
    for (const sign of [-1,1]) {
      const m=(x:number,y:number,z:number):Point=>[612+sign*x,y,z]
      tube(mask,brass,[m(4,96,0),m(12,107,0),m(18,108,0),m(24,100,0),m(35,107,0)].map(([x,y])=>[x,y,faceDepth(x,y)+.4]),1.3)
    }
    tube(mask,gold,[[612,123,0],[612,143,0],[613,163,0],[613,185,0]].map(([x,y])=>[x,y,faceDepth(x,y)+.6]),2.45)
    tube(belt,iron,[[516,592,64],[534,612,84],[574,626,93],[615,632,102],[656,620,94],[690,597,77]],3.2)
    tube(belt,edging,[[520,595,65],[542,614,83],[585,628,97],[623,629,101],[666,615,91],[689,598,77]],1.3)
    tube(inset,hem,[[623,395,90],[618,440,93],[611,491,89],[605,538,79]],8)
  }
  if(level>=3) {
    cream.color.setHex(0xa38465)
    hem.color.setHex(0xbb9d80)
    lining.color.setHex(0x190f0a)
    leather.color.setHex(0x653618)
    edging.color.setHex(0x3d2417)
    gold.color.setHex(0xa16528)
    gold.roughness=.46
    gold.metalness=.73
    brass.color.setHex(0x774413)
    dark.color.setHex(0x191512)
    glove.color.setHex(0x241c16)
    boot.color.setHex(0x2b1a11)
    const surfaces = [
      {mat:cream, frequency:2.6, color:.13, bump:.46, kind:1},
      {mat:hem, frequency:3.0, color:.10, bump:.39, kind:1},
      {mat:coatCloth, frequency:2.8, color:.19, bump:.42, kind:1},
      {mat:dark, frequency:1.70, color:.48, bump:.79, kind:2},
      {mat:lining, frequency:1.8, color:.21, bump:.37, kind:2},
      {mat:leather, frequency:1.32, color:.32, bump:.33, kind:0},
      {mat:guardLeather, frequency:1.46, color:.35, bump:.39, kind:0},
      {mat:edging, frequency:1.71, color:.24, bump:.27, kind:0},
      {mat:boot, frequency:1.75, color:.36, bump:.43, kind:0},
      {mat:glove, frequency:2.1, color:.23, bump:.35, kind:0},
      {mat:gold, frequency:2.3, color:.23, bump:.17, kind:3},
    ]
    for (const {mat,frequency,color,bump,kind} of surfaces) {
      if (kind===1 || kind===2) mat.specularIntensity=.18
      else if (kind===0) mat.specularIntensity=.40
      mat.onBeforeCompile = shader => {
        shader.vertexShader = 'varying vec3 guardSurface;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nguardSurface = position;')
        shader.fragmentShader = 'varying vec3 guardSurface;\n' + shader.fragmentShader
        shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          vec3 q = guardSurface * ${frequency.toFixed(3)};
          vec3 f = fwidth(q);
          float ny = q.y + .17*sin(q.z*.43);
          float low = sin(q.x*.071 + sin(q.y*.097))*cos(q.y*.059 + q.z*.109);
          float med = sin(q.x*.303 + q.z*.272 + low)*cos(q.y*.256 - q.z*.039);
          float textileX = q.x + .51*q.z;
          float knit = sin(1.22*ny + .48*sin(textileX*1.94)) * cos(textileX*1.68 + .42*sin(ny*1.22));
          float weave = sin(ny*1.95+textileX*.38) * sin(textileX*1.84);
          float pore = sin(q.x+q.z*.62)*sin(ny*1.21-q.z*.31);
          float visibility = 1.0 - smoothstep(.55, 2.25, max(max(f.x,f.y),f.z));
          float guarded = ${kind===1?'weave':kind===2?'knit':'pore'} * visibility;
          float guardRelief = (${kind===0?'pore * .51 + med * .18':'guarded * .41 + med * .15'});
          float guardAmbient = mix(.81, 1., smoothstep(-1., .4, low*.73+med*.27));
          diffuseColor.rgb *= 1. + ${color} * (guarded*.62 + low*.26 + med*.12);
        `)
        shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          float resistance = sin(dot(q,vec3(.69,.081,-.422))) * cos(dot(q,vec3(.061,.423,.71)));
          roughnessFactor = clamp(roughnessFactor + resistance*.085 + med*.035,.18,1.);
        `)
        shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          vec3 surfDx = dFdx(-vViewPosition), surfDy = dFdy(-vViewPosition);
          vec3 gradX = cross(surfDy, normal), gradY = cross(normal, surfDx);
          float det = dot(surfDx,gradX)*faceDirection;
          vec3 reliefGrad = gradX*dFdx(guardRelief)+gradY*dFdy(guardRelief);
          normal = normalize(abs(det)*normal-sign(det)*reliefGrad*${bump*.00042});
        `)
        shader.fragmentShader = shader.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= guardAmbient;')
      }
      mat.customProgramCacheKey = () => `temple-guard-${kind}-${frequency}-${color}-${bump}`
    }
  }

  const pivots = parts.map(p=>p.position.clone())
  root.userData.sculptRuntime={
    parts,
    getPart: (object: THREE.Object3D) => parts.find(p=>p.name===object.userData.componentId),
    setExplode: (distance: number) => {
      parts.forEach((node, i) => {
        node.position.copy(pivots[i])
        if(node.parent===body) node.position.y=(node.position.y-600)*(1+distance)+600
        else node.position.multiplyScalar(1+distance)
      })
    },
  }
  body.scale.z *= .85
  return root
}
