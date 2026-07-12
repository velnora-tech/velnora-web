const { useEffect, useRef } = React;

window.AppComponents.Background3D = ({ page }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current || !window.THREE) return;
    const canvas = canvasRef.current;
    const scene = new window.THREE.Scene();
    const camera = new window.THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.z = 4.5;

    const renderer = new window.THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const ambientLight = new window.THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);

    const cyanLight = new window.THREE.DirectionalLight(0x00f2fe, 1.8);
    cyanLight.position.set(-5, 5, 4);
    scene.add(cyanLight);

    const productGroup = new window.THREE.Group();
    scene.add(productGroup);

    const coreGeo = new window.THREE.SphereGeometry(0.7, 32, 32);
    const coreMat = new window.THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.0 });
    const bhCore = new window.THREE.Mesh(coreGeo, coreMat);
    bhCore.scale.set(1.4, 0.75, 0.75);
    productGroup.add(bhCore);

    // Accretion Disk (Particles)
    const diskGeo = new window.THREE.BufferGeometry();
    const diskCount = 2000;
    const diskPos = new Float32Array(diskCount * 3);
    const diskColors = new Float32Array(diskCount * 3);
    const colorInside = new window.THREE.Color(0xffffff);
    const colorOutside = new window.THREE.Color(0x00f2fe);
    for(let i=0; i<diskCount; i++) {
        const radius = 1.0 + Math.random() * 1.5;
        const theta = Math.random() * Math.PI * 2;
        diskPos[i*3] = Math.cos(theta) * radius;
        diskPos[i*3+1] = (Math.random() - 0.5) * 0.1;
        diskPos[i*3+2] = Math.sin(theta) * radius;
        
        const mixedColor = colorInside.clone().lerp(colorOutside, (radius - 1.0) / 1.5);
        diskColors[i*3] = mixedColor.r;
        diskColors[i*3+1] = mixedColor.g;
        diskColors[i*3+2] = mixedColor.b;
    }
    diskGeo.setAttribute('position', new window.THREE.BufferAttribute(diskPos, 3));
    diskGeo.setAttribute('color', new window.THREE.BufferAttribute(diskColors, 3));
    const diskMat = new window.THREE.PointsMaterial({ size: 0.05, vertexColors: true, transparent: true, opacity: 0.8, blending: window.THREE.AdditiveBlending });
    const accretionDisk = new window.THREE.Points(diskGeo, diskMat);
    accretionDisk.rotation.x = 1.3; // Tilt to look like a galaxy disc
    productGroup.add(accretionDisk);

    // Planets
    const planets = [];
    const planetColors = [0xff5722, 0x4caf50, 0x9c27b0, 0x03a9f4];
    const orbitSpeeds = [0.015, 0.01, 0.008, 0.005];
    const orbitDistances = [2.5, 3.5, 4.5, 6.0];
    
    for (let i = 0; i < 4; i++) {
        const pGeo = new window.THREE.SphereGeometry(0.1 + Math.random() * 0.1, 16, 16);
        const pMat = new window.THREE.MeshStandardMaterial({ 
            color: planetColors[i], 
            roughness: 0.8, 
            metalness: 0.2 
        });
        const planet = new window.THREE.Mesh(pGeo, pMat);
        
        // Starting random angle
        const angle = Math.random() * Math.PI * 2;
        planet.position.x = Math.cos(angle) * orbitDistances[i];
        planet.position.z = Math.sin(angle) * orbitDistances[i];
        // Slight vertical offset for a natural look
        planet.position.y = (Math.random() - 0.5) * 0.5;
        
        productGroup.add(planet);
        
        planets.push({
            mesh: planet,
            distance: orbitDistances[i],
            speed: orbitSpeeds[i],
            angle: angle,
            yOffset: planet.position.y
        });
    }

    // Background Stars
    const starGeo = new window.THREE.BufferGeometry();
    const starCount = 3000;
    const starPos = new Float32Array(starCount * 3);
    for(let i=0; i<starCount; i++) {
        starPos[i*3] = (Math.random() - 0.5) * 20;
        starPos[i*3+1] = (Math.random() - 0.5) * 20;
        starPos[i*3+2] = (Math.random() - 0.5) * 20 - 5;
    }
    starGeo.setAttribute('position', new window.THREE.BufferAttribute(starPos, 3));
    const starMat = new window.THREE.PointsMaterial({ color: 0xffffff, size: 0.05, transparent: true, opacity: 0.6 });
    const stars = new window.THREE.Points(starGeo, starMat);
    scene.add(stars);
    let frameId;
    let currentScroll = 0;
    
    const handleScroll = () => { currentScroll = window.scrollY || 0; };
    window.addEventListener("scroll", handleScroll);

    const animate = () => {
      productGroup.rotation.y += 0.005;
      productGroup.rotation.z += 0.002;
      
      let targetX = 0, targetY = 0, targetScale = 0.6, targetOpacity = 1.0;
      
      if (page === "landing") {
        targetX = (currentScroll / window.innerHeight) * 2.0; // Move more dramatically
        targetY = (currentScroll / window.innerHeight) * -0.5;
        targetScale = 0.6 + (currentScroll / window.innerHeight) * 0.2;
      } else if (page === "auth") {
        targetX = -1.4;
        targetScale = 0.7;
      } else {
        targetX = 1.6;
        targetY = -0.5;
        targetScale = 0.45;
        targetOpacity = 0.25;
      }
      
      productGroup.position.x += (targetX - productGroup.position.x) * 0.05;
      productGroup.position.y += (targetY - productGroup.position.y) * 0.05;
      
      const cs = productGroup.scale.x;
      const ns = cs + (targetScale - cs) * 0.05;
      productGroup.scale.set(ns, ns, ns);
      coreMat.opacity += (targetOpacity - coreMat.opacity) * 0.1;

      // Orbit planets
      planets.forEach(p => {
          p.angle += p.speed;
          p.mesh.position.x = Math.cos(p.angle) * p.distance;
          p.mesh.position.z = Math.sin(p.angle) * p.distance;
          // Rotate planet on its own axis
          p.mesh.rotation.y += 0.02;
      });

      // Parallax and slow rotation for stars
      stars.rotation.y += 0.0005;
      stars.position.y = currentScroll * 0.001;

      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener("scroll", handleScroll);
      cancelAnimationFrame(frameId);
    };
  }, [page]);

  return (
    <div className="hero-canvas-container">
      <canvas id="canvas-3d" ref={canvasRef}></canvas>
    </div>
  );
};
