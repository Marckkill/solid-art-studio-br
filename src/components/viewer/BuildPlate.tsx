import { Grid } from '@react-three/drei';

/** Mesa de impressão no plano XY (mundo Z-up). O Grid do drei nasce no plano XZ, então rotacionamos. */
export function BuildPlate({ size = 300 }: { size?: number }) {
  return (
    <Grid
      args={[size, size]}
      rotation={[-Math.PI / 2, 0, 0]}
      cellSize={10}
      cellThickness={0.6}
      cellColor="#2c3440"
      sectionSize={50}
      sectionThickness={1.1}
      sectionColor="#46586a"
      fadeDistance={size * 1.8}
      fadeStrength={1.5}
      infiniteGrid={false}
    />
  );
}
