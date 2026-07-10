import { Header } from './components/layout/Header';
import { UploadDropzone } from './components/upload/UploadDropzone';
import { FileList } from './components/upload/FileList';
import { Viewer3D } from './components/viewer/Viewer3D';
import { SelectedStats } from './components/viewer/SelectedStats';
import { SettingsPanel } from './components/settings/SettingsPanel';
import { PerPartOverrides } from './components/settings/PerPartOverrides';
import { ResultsTable } from './components/results/ResultsTable';
import { ProjectTotals } from './components/results/ProjectTotals';
import { ExportButtons } from './components/results/ExportButtons';
import { useAppStore } from './store/useAppStore';

export function App() {
  const advanced = useAppStore((s) => s.mode === 'advanced');
  return (
    <div className="app">
      <Header />
      <div className={`main${advanced ? '' : ' simple'}`}>
        <div className="col">
          <div className="panel">
            <UploadDropzone />
          </div>
          <div className="panel" style={{ flex: 1 }}>
            <FileList />
          </div>
        </div>

        <div className="col col-center">
          <Viewer3D />
          <SelectedStats />
          {advanced && <PerPartOverrides />}
        </div>

        {advanced && (
          <div className="col">
            <SettingsPanel />
          </div>
        )}
      </div>

      <div className="results">
        <div className="results-head">
          <h3>Orçamento detalhado</h3>
          <span className="spacer" style={{ flex: 1 }} />
          <ExportButtons />
        </div>
        <ResultsTable />
        <ProjectTotals />
      </div>
    </div>
  );
}
