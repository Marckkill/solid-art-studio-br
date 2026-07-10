import { Canvas } from '@react-three/fiber';
import { Bounds, OrbitControls } from '@react-three/drei';
import { useAppStore } from '../../store/useAppStore';
import { getGeometry } from '../../store/geometryRegistry';
import { ModelMesh } from './ModelMesh';
import { BuildPlate } from './BuildPlate';

export function Viewer3D() {
  const selectedId = useAppStore((s) => s.selectedId);
  const files = useAppStore((s) => s.files);
  const showOverhang = useAppStore((s) => s.showOverhang);
  const toggleOverhang = useAppStore((s) => s.toggleOverhang);

  const file = selectedId ? files[selectedId] : null;
  const entry = selectedId ? getGeometry(selectedId) : undefined;
  const ready = !!(entry && file?.support && file.status === 'ready');

  return (
    <div className="viewer-wrap">
      <Canvas
        className="viewer-canvas"
        camera={{ position: [150, -175, 130], up: [0, 0, 1], fov: 42, near: 0.1, far: 6000 }}
        dpr={[1, 2]}
      >
        <ambientLight intensity={0.55} />
        <hemisphereLight args={['#dfe7ef', '#191d24', 0.55]} />
        <directionalLight position={[90, -70, 160]} intensity={1.15} />
        <directionalLight position={[-110, 90, 60]} intensity={0.4} />
        <BuildPlate />
        {ready && entry && file?.support && (
          <Bounds key={entry.geometry.uuid} fit clip observe margin={1.3}>
            <ModelMesh
              geometry={entry.geometry}
              faceMask={file.support.faceMask}
              showOverhang={showOverhang}
            />
          </Bounds>
        )}
        <OrbitControls makeDefault enableDamping dampingFactor={0.12} />
      </Canvas>

      {!ready && (
        <div className="viewer-empty">
          <div style={{ fontSize: 34 }}>🧊</div>
          <div>{file ? 'Processando modelo…' : 'Selecione um modelo para visualizar'}</div>
        </div>
      )}

      <div className="viewer-overlay">
        <button className="btn btn-sm" onClick={toggleOverhang}>
          {showOverhang ? '◤ Overhangs: ON' : '◲ Overhangs: OFF'}
        </button>
        {showOverhang && ready && (
          <span className="legend">
            <span className="dot" /> área que precisa de suporte
          </span>
        )}
      </div>
    </div>
  );
}
