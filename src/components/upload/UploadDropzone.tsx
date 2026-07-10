import { useDropzone } from 'react-dropzone';
import { useAppStore } from '../../store/useAppStore';

export function UploadDropzone() {
  const addFiles = useAppStore((s) => s.addFiles);
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: (accepted) => addFiles(accepted),
    accept: { 'model/stl': ['.stl'], 'application/octet-stream': ['.stl'] },
    multiple: true,
  });

  return (
    <div {...getRootProps({ className: `dropzone${isDragActive ? ' active' : ''}` })}>
      <input {...getInputProps()} />
      <div className="big">📦</div>
      <div>
        <strong>Arraste seus .STL aqui</strong>
      </div>
      <div className="hint">ou clique para selecionar — vários arquivos de uma vez</div>
    </div>
  );
}
