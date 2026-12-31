// Run npm run models:service after changing the procedural anatomy meshes.
import { mkdir } from 'node:fs/promises'
import { Document, NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions'
import { meshopt, simplify, weld } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { makeBike } from '../../src/modules/anatomy/bike.js'
import { collection } from '../../src/data/anatomyCollection.js'

await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready])
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
  .registerDependencies({'meshopt.encoder': MeshoptEncoder})
await mkdir('public/service-bikes', {recursive:true})

for (const model of collection) {
  const {root, groups} = makeBike(model, true)
  root.updateMatrixWorld(true)
  const doc = new Document()
  const scene = doc.createScene()
  const buffer = doc.createBuffer()
  const attribute = (values, type) => doc.createAccessor().setType(type).setArray(values).setBuffer(buffer)
  // Bake local transforms and combine the materials of each selectable part.
  for (const [name, group] of groups) {
    const positions = [], normals = [], indices = []
    group.traverse(object => {
      if (!object.isMesh) return
      const geo = object.geometry.clone().applyMatrix4(object.matrixWorld)
      if (!geo.attributes.normal) geo.computeVertexNormals()
      const offset = positions.length / 3
      for (const x of geo.attributes.position.array) positions.push(x)
      for (const x of geo.attributes.normal.array) normals.push(x)
      const count = geo.index?.count ?? geo.attributes.position.count
      for (let i = 0; i < count; ++i) indices.push(offset + (geo.index?.array[i] ?? i))
    })
    if (!indices.length) continue
    const prim = doc.createPrimitive()
      .setAttribute('POSITION',attribute(new Float32Array(positions),'VEC3'))
      .setAttribute('NORMAL',attribute(new Float32Array(normals),'VEC3'))
      .setIndices(attribute(new Uint32Array(indices),'SCALAR'))
    scene.addChild(doc.createNode(name).setMesh(doc.createMesh().addPrimitive(prim)))
  }
  await doc.transform(
    weld(),
    simplify({simplifier:MeshoptSimplifier,ratio:.23,error:.008}),
    meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:14}),
  )
  console.log(model.name, doc.getRoot().listMeshes().reduce((n,m) => n+m.listPrimitives()[0].getIndices().getCount()/3,0))
  await io.write('public/service-bikes/'+model.id+'.glb',doc)
}
