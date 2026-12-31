import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { collection } from '../src/data/anatomyCollection.js'

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
for (const model of collection) {
  test('Service preview keeps selectable meshes for ' + model.name, async () => {
    const file = new URL('../public/service-bikes/' + model.id + '.glb', import.meta.url)
    const bytes = await readFile(file)
    const {scene} = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length), '')
    const required = ['tire','rearTire','disc','caliper','fork','battery','head','case']
    assert.ok(scene.getObjectByName('throttle') || scene.getObjectByName('carb'))
    if (model.type === 'matic') required.push('lid','belt')
    for (const name of required) assert.ok(scene.getObjectByName(name)?.isMesh, name)
    assert.ok(scene.children.every(part => part.isMesh && part.geometry.index))
    const triangles = scene.children.reduce((n,part) => n + part.geometry.index.count/3,0)
    assert.ok(triangles < 70000, model.name + ' exceeds the preview geometry budget')
  })
}
