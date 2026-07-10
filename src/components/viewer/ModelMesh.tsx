import { useMemo } from 'react';
import * as THREE from 'three';

interface Props {
  geometry: THREE.BufferGeometry;
  faceMask: Uint8Array;
  showOverhang: boolean;
}

const BASE_COLOR: [number, number, number] = [0.62, 0.66, 0.72];
const OVERHANG_COLOR: [number, number, number] = [0.94, 0.22, 0.22];

export function ModelMesh({ geometry, faceMask, showOverhang }: Props) {
  // Posiciona o modelo apoiado na mesa (drop-to-bed) e centrado em XY.
  const position = useMemo<[number, number, number]>(() => {
    geometry.computeBoundingBox();
    const bb = geometry.boundingBox!;
    return [-(bb.min.x + bb.max.x) / 2, -(bb.min.y + bb.max.y) / 2, -bb.min.z];
  }, [geometry]);

  // Cores por vértice para realçar os triângulos em balanço.
  const useVertexColors = useMemo(() => {
    if (!showOverhang || faceMask.length === 0) {
      geometry.deleteAttribute('color');
      return false;
    }
    const tri = faceMask.length;
    const colors = new Float32Array(tri * 9);
    for (let t = 0; t < tri; t++) {
      const c = faceMask[t] ? OVERHANG_COLOR : BASE_COLOR;
      for (let v = 0; v < 3; v++) {
        const o = t * 9 + v * 3;
        colors[o] = c[0];
        colors[o + 1] = c[1];
        colors[o + 2] = c[2];
      }
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return true;
  }, [geometry, faceMask, showOverhang]);

  return (
    <mesh geometry={geometry} position={position}>
      {useVertexColors ? (
        <meshStandardMaterial vertexColors metalness={0.04} roughness={0.72} flatShading />
      ) : (
        <meshStandardMaterial color="#9aa4b2" metalness={0.04} roughness={0.68} flatShading />
      )}
    </mesh>
  );
}
