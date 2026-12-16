import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { FarmPlacements, FarmStructureId } from '@/lib/sustainableFarmBuilder'

interface SustainableFarmBuilderSceneProps {
  placements: FarmPlacements
  onPlotClick: (plotIndex: number) => void
  onSceneError: (message: string) => void
}

const BOARD_POSITIONS = Array.from({ length: 16 }, (_, index) => {
  const column = index % 4
  const row = Math.floor(index / 4)
  return new THREE.Vector3(-3 + column * 2, 0, -3 + row * 2)
})

function createMesh(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  position: THREE.Vector3,
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.copy(position)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

function createCropBed(): THREE.Group {
  const group = new THREE.Group()
  group.add(createMesh(
    new THREE.BoxGeometry(1.25, 0.16, 1.05),
    new THREE.MeshStandardMaterial({ color: '#76512d' }),
    new THREE.Vector3(0, 0.16, 0),
  ))

  for (let row = 0; row < 3; row += 1) {
    for (let column = 0; column < 3; column += 1) {
      const x = -0.38 + column * 0.38
      const z = -0.31 + row * 0.3
      group.add(createMesh(
        new THREE.CylinderGeometry(0.035, 0.05, 0.38, 7),
        new THREE.MeshStandardMaterial({ color: '#4d8b36' }),
        new THREE.Vector3(x, 0.4, z),
      ))
      const leaves = createMesh(
        new THREE.SphereGeometry(0.17, 8, 6),
        new THREE.MeshStandardMaterial({ color: column % 2 ? '#65b947' : '#82cf53' }),
        new THREE.Vector3(x, 0.57, z),
      )
      leaves.scale.set(1.2, 0.65, 0.8)
      group.add(leaves)
    }
  }

  return group
}

function createSolarArray(): THREE.Group {
  const group = new THREE.Group()
  group.add(createMesh(
    new THREE.BoxGeometry(0.12, 0.72, 0.12),
    new THREE.MeshStandardMaterial({ color: '#888d8b' }),
    new THREE.Vector3(0, 0.48, 0),
  ))
  const panel = createMesh(
    new THREE.BoxGeometry(1.05, 0.08, 0.76),
    new THREE.MeshStandardMaterial({ color: '#174d83', metalness: 0.45, roughness: 0.28 }),
    new THREE.Vector3(0, 0.84, 0),
  )
  panel.rotation.x = -0.3
  group.add(panel)
  const frame = createMesh(
    new THREE.BoxGeometry(1.12, 0.055, 0.83),
    new THREE.MeshStandardMaterial({ color: '#d3e2e8', metalness: 0.55 }),
    new THREE.Vector3(0, 0.89, 0),
  )
  frame.rotation.x = -0.3
  group.add(frame)
  return group
}

function createRainTank(): THREE.Group {
  const group = new THREE.Group()
  group.add(createMesh(
    new THREE.CylinderGeometry(0.42, 0.42, 1.05, 20),
    new THREE.MeshStandardMaterial({ color: '#318db1', roughness: 0.35, metalness: 0.1 }),
    new THREE.Vector3(0, 0.67, 0),
  ))
  group.add(createMesh(
    new THREE.CylinderGeometry(0.44, 0.44, 0.12, 20),
    new THREE.MeshStandardMaterial({ color: '#a9e3ed', metalness: 0.2 }),
    new THREE.Vector3(0, 1.22, 0),
  ))
  group.add(createMesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.5, 8),
    new THREE.MeshStandardMaterial({ color: '#e5eee7' }),
    new THREE.Vector3(0.37, 0.35, 0.45),
  ))
  return group
}

function createWindTurbine(): { group: THREE.Group; rotor: THREE.Group } {
  const group = new THREE.Group()
  group.add(createMesh(
    new THREE.CylinderGeometry(0.07, 0.13, 1.5, 10),
    new THREE.MeshStandardMaterial({ color: '#edf2ea', metalness: 0.35 }),
    new THREE.Vector3(0, 0.83, 0),
  ))

  const rotor = new THREE.Group()
  rotor.position.set(0, 1.62, 0)
  for (let bladeIndex = 0; bladeIndex < 3; bladeIndex += 1) {
    const blade = createMesh(
      new THREE.BoxGeometry(0.1, 0.68, 0.06),
      new THREE.MeshStandardMaterial({ color: '#f5f8ee' }),
      new THREE.Vector3(0, 0.38, 0),
    )
    blade.rotation.z = bladeIndex * ((Math.PI * 2) / 3)
    rotor.add(blade)
  }
  rotor.add(createMesh(
    new THREE.SphereGeometry(0.12, 12, 10),
    new THREE.MeshStandardMaterial({ color: '#e9a23b', metalness: 0.25 }),
    new THREE.Vector3(0, 0, 0),
  ))
  group.add(rotor)
  return { group, rotor }
}

function createCompost(): THREE.Group {
  const group = new THREE.Group()
  group.add(createMesh(
    new THREE.BoxGeometry(0.95, 0.72, 0.8),
    new THREE.MeshStandardMaterial({ color: '#89552f' }),
    new THREE.Vector3(0, 0.48, 0),
  ))
  group.add(createMesh(
    new THREE.BoxGeometry(1, 0.12, 0.86),
    new THREE.MeshStandardMaterial({ color: '#bd8b4e' }),
    new THREE.Vector3(0, 0.9, 0),
  ))
  for (let index = 0; index < 3; index += 1) {
    const sprout = createMesh(
      new THREE.SphereGeometry(0.1, 8, 6),
      new THREE.MeshStandardMaterial({ color: '#6bb84c' }),
      new THREE.Vector3(-0.25 + index * 0.25, 1.04, 0),
    )
    sprout.scale.set(1.4, 0.65, 0.8)
    group.add(sprout)
  }
  return group
}

function createStructure(id: FarmStructureId): { group: THREE.Group; rotor?: THREE.Group } {
  if (id === 'crop-bed') return { group: createCropBed() }
  if (id === 'solar-array') return { group: createSolarArray() }
  if (id === 'rain-tank') return { group: createRainTank() }
  if (id === 'wind-turbine') return createWindTurbine()
  return { group: createCompost() }
}

function createTree(scene: THREE.Scene, x: number, z: number) {
  const trunk = createMesh(
    new THREE.CylinderGeometry(0.14, 0.2, 1.1, 8),
    new THREE.MeshStandardMaterial({ color: '#79502e' }),
    new THREE.Vector3(x, 0.55, z),
  )
  const crown = createMesh(
    new THREE.SphereGeometry(0.7, 10, 8),
    new THREE.MeshStandardMaterial({ color: '#4c963f' }),
    new THREE.Vector3(x, 1.35, z),
  )
  crown.scale.set(1, 1.1, 0.9)
  scene.add(trunk, crown)
}

function disposeObjectResources(root: THREE.Object3D) {
  root.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      object.geometry.dispose()
      const materials = Array.isArray(object.material) ? object.material : [object.material]
      materials.forEach((material) => material.dispose())
    }
  })
}

export function SustainableFarmBuilderScene({ placements, onPlotClick, onSceneError }: SustainableFarmBuilderSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<THREE.Scene | null>(null)
  const structuresGroupRef = useRef<THREE.Group | null>(null)
  const plotMeshesRef = useRef<THREE.Mesh[]>([])
  const rotorsRef = useRef<THREE.Group[]>([])
  const onPlotClickRef = useRef(onPlotClick)
  const onSceneErrorRef = useRef(onSceneError)

  useEffect(() => {
    onPlotClickRef.current = onPlotClick
  }, [onPlotClick])

  useEffect(() => {
    onSceneErrorRef.current = onSceneError
  }, [onSceneError])

  useEffect(() => {
    const canvas = canvasRef.current
    const container = canvas?.parentElement
    if (!canvas || !container) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false })
    } catch (error) {
      console.error('Could not initialize the 3D farm scene:', error)
      onSceneErrorRef.current('WebGL could not start in this browser. Use the accessible field grid below or enable WebGL.')
      return
    }

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#bfe8fa')
    scene.fog = new THREE.Fog('#bfe8fa', 18, 38)
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80)
    camera.position.set(10, 10, 13)
    camera.lookAt(0, 0.3, 0)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.target.set(0, 0.35, 0)
    controls.minDistance = 9
    controls.maxDistance = 19
    controls.maxPolarAngle = Math.PI / 2.15

    scene.add(new THREE.HemisphereLight('#e5f7ff', '#586844', 2.2))
    const sunlight = new THREE.DirectionalLight('#fff0c1', 3)
    sunlight.position.set(-5, 12, 7)
    sunlight.castShadow = true
    sunlight.shadow.mapSize.set(1024, 1024)
    scene.add(sunlight)

    const ground = createMesh(
      new THREE.PlaneGeometry(18, 18),
      new THREE.MeshStandardMaterial({ color: '#7fbd55', roughness: 1 }),
      new THREE.Vector3(0, -0.12, 0),
    )
    ground.rotation.x = -Math.PI / 2
    ground.receiveShadow = true
    scene.add(ground)

    const path = createMesh(
      new THREE.BoxGeometry(1, 0.025, 9.5),
      new THREE.MeshStandardMaterial({ color: '#d4bd87', roughness: 1 }),
      new THREE.Vector3(0, -0.085, 0),
    )
    scene.add(path)

    const plots: THREE.Mesh[] = []
    BOARD_POSITIONS.forEach((position, plotIndex) => {
      const plot = createMesh(
        new THREE.BoxGeometry(1.72, 0.16, 1.72),
        new THREE.MeshStandardMaterial({ color: plotIndex % 2 ? '#93653b' : '#865a33', roughness: 1 }),
        new THREE.Vector3(position.x, 0, position.z),
      )
      plot.userData.plotIndex = plotIndex
      plots.push(plot)
      scene.add(plot)
    })

    createTree(scene, -5.3, -4.8)
    createTree(scene, 5.2, -4.8)
    createTree(scene, -5.3, 4.8)
    createTree(scene, 5.2, 4.8)
    const sun = createMesh(
      new THREE.SphereGeometry(0.55, 20, 16),
      new THREE.MeshBasicMaterial({ color: '#ffe28a' }),
      new THREE.Vector3(-6, 6, -6),
    )
    scene.add(sun)

    const structuresGroup = new THREE.Group()
    scene.add(structuresGroup)
    sceneRef.current = scene
    structuresGroupRef.current = structuresGroup
    plotMeshesRef.current = plots

    const resize = () => {
      const width = Math.max(container.clientWidth, 1)
      const height = Math.max(container.clientHeight, 1)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
      renderer.setSize(width, height, false)
    }
    resize()
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(container)

    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    let pointerStart: { x: number; y: number } | null = null
    const handlePointerDown = (event: PointerEvent) => {
      pointerStart = { x: event.clientX, y: event.clientY }
    }
    const handlePointerUp = (event: PointerEvent) => {
      if (!pointerStart || Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) > 5) {
        pointerStart = null
        return
      }
      pointerStart = null
      const bounds = canvas.getBoundingClientRect()
      pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1
      pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const [hit] = raycaster.intersectObjects(plotMeshesRef.current)
      if (hit) onPlotClickRef.current(Number(hit.object.userData.plotIndex))
    }
    canvas.addEventListener('pointerdown', handlePointerDown)
    canvas.addEventListener('pointerup', handlePointerUp)

    let animationFrame = 0
    const animate = () => {
      animationFrame = window.requestAnimationFrame(animate)
      rotorsRef.current.forEach((rotor) => { rotor.rotation.z += 0.025 })
      controls.update()
      renderer.render(scene, camera)
    }
    animate()

    return () => {
      window.cancelAnimationFrame(animationFrame)
      resizeObserver.disconnect()
      canvas.removeEventListener('pointerdown', handlePointerDown)
      canvas.removeEventListener('pointerup', handlePointerUp)
      controls.dispose()
      renderer.dispose()
      scene.traverse(disposeObjectResources)
      sceneRef.current = null
      structuresGroupRef.current = null
      plotMeshesRef.current = []
      rotorsRef.current = []
    }
  }, [])

  useEffect(() => {
    const scene = sceneRef.current
    const structuresGroup = structuresGroupRef.current
    if (!scene || !structuresGroup) return

    structuresGroup.children.forEach(disposeObjectResources)
    structuresGroup.clear()
    rotorsRef.current = []
    Object.entries(placements).forEach(([plotIndex, structureId]) => {
      if (!structureId) return
      const placement = createStructure(structureId)
      const boardPosition = BOARD_POSITIONS[Number(plotIndex)]
      if (!boardPosition) return
      placement.group.position.set(boardPosition.x, 0, boardPosition.z)
      structuresGroup.add(placement.group)
      if (placement.rotor) rotorsRef.current.push(placement.rotor)
    })
  }, [placements])

  return (
    <canvas
      ref={canvasRef}
      aria-label="Interactive 3D sustainable farm. Click an empty soil plot to build; drag to rotate and scroll to zoom."
      className="h-full min-h-[360px] w-full touch-none rounded-2xl"
    />
  )
}
