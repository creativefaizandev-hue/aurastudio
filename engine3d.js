/**
 * AURA Studio - Interactive 3D WebGL Viewport Engine
 * Powered by Three.js with lighting, materials, mesh primitive management, and transforms
 */
class Engine3D {
  constructor(containerEl, onSelectMesh) {
    this.container = containerEl;
    this.onSelectMesh = onSelectMesh;
    this.meshes = [];
    this.selectedMesh = null;

    this.initScene();
  }

  initScene() {
    // 1. Scene setup
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0B1020');

    // 2. Camera setup
    this.camera = new THREE.PerspectiveCamera(45, this.container.clientWidth / this.container.clientHeight, 0.1, 1000);
    this.camera.position.set(5, 5, 8);

    // 3. Renderer setup
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.container.appendChild(this.renderer.domElement);

    // 4. Orbit Controls
    if (THREE.OrbitControls) {
      this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.05;
    }

    // 5. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0x22d3ee, 1.2);
    dirLight.position.set(5, 10, 7);
    dirLight.castShadow = true;
    this.scene.add(dirLight);

    const pointLight = new THREE.PointLight(0x7c3aed, 1.5, 10);
    pointLight.position.set(-3, 3, 2);
    this.scene.add(pointLight);

    // 6. Grid Helper
    const gridHelper = new THREE.GridHelper(20, 20, 0x22d3ee, 0x24324a);
    gridHelper.position.y = -0.01;
    this.scene.add(gridHelper);

    // Initial default 3D Objects
    this.add3DShape('cube', { x: -1.5, y: 0.5, z: 0, color: 0x7c3aed });
    this.add3DShape('sphere', { x: 1.5, y: 0.75, z: 0, color: 0x22d3ee });

    // Window Resize Handling
    window.addEventListener('resize', () => {
      if (!this.container.clientWidth) return;
      this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    });

    this.animate();
  }

  add3DShape(shape, props = {}) {
    let geometry;
    switch (shape) {
      case 'sphere':
        geometry = new THREE.SphereGeometry(0.75, 32, 32);
        break;
      case 'cylinder':
        geometry = new THREE.CylinderGeometry(0.5, 0.5, 1.5, 32);
        break;
      case 'torus':
        geometry = new THREE.TorusGeometry(0.7, 0.25, 16, 100);
        break;
      case 'plane':
        geometry = new THREE.PlaneGeometry(5, 5);
        break;
      case 'cube':
      default:
        geometry = new THREE.BoxGeometry(1.2, 1.2, 1.2);
        break;
    }

    const material = new THREE.MeshStandardMaterial({
      color: props.color || 0x7c3aed,
      roughness: 0.3,
      metalness: 0.2
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(props.x || 0, props.y || 0.6, props.z || 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { id: '3d-' + Date.now(), type: shape, name: `3D ${shape.toUpperCase()}` };

    if (shape === 'plane') {
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0;
    }

    this.scene.add(mesh);
    this.meshes.push(mesh);
    this.selectMesh(mesh);
  }

  selectMesh(mesh) {
    this.selectedMesh = mesh;
    if (this.onSelectMesh) {
      this.onSelectMesh(mesh ? {
        id: mesh.userData.id,
        type: '3d-' + mesh.userData.type,
        text: mesh.userData.name,
        x: mesh.position.x,
        y: mesh.position.y,
        z: mesh.position.z,
        rotX: mesh.rotation.x,
        rotY: mesh.rotation.y,
        bgColor: '#' + mesh.material.color.getHexString()
      } : null);
    }
  }

  updateSelectedTransform(props) {
    if (!this.selectedMesh) return;
    if (props.x !== undefined) this.selectedMesh.position.x = parseFloat(props.x);
    if (props.y !== undefined) this.selectedMesh.position.y = parseFloat(props.y);
    if (props.z !== undefined) this.selectedMesh.position.z = parseFloat(props.z);
    if (props.bgColor) this.selectedMesh.material.color.set(props.bgColor);
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    if (this.controls) this.controls.update();

    // Gentle floating rotation for idle unselected objects
    this.meshes.forEach(m => {
      if (m !== this.selectedMesh && m.userData.type !== 'plane') {
        m.rotation.y += 0.005;
      }
    });

    this.renderer.render(this.scene, this.camera);
  }
}