// Amostrador "superfície abaixo" acelerado com three-mesh-bvh (usado no Web Worker).
// Não é importado pelos testes puros (depende de three). Modo 'surface'.

import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import type { BelowSampler } from './types';

export function makeBvhBelowSampler(positions: Float32Array): BelowSampler {
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const bvh = new MeshBVH(geom);

  const origin = new THREE.Vector3();
  const dir = new THREE.Vector3(0, 0, -1);
  const ray = new THREE.Ray();
  const EPS = 1e-3;

  return (x: number, y: number, zFrom: number): number => {
    origin.set(x, y, zFrom - EPS);
    ray.set(origin, dir);
    const hit = bvh.raycastFirst(ray, THREE.DoubleSide) as THREE.Intersection | null;
    return hit ? hit.point.z : -Infinity;
  };
}
