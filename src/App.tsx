import { FlightHud } from './ui/FlightHud';
import { SpaceCanvas } from './ui/SpaceCanvas';

export function App() {
  return (
    <main className="hud-root">
      <SpaceCanvas />
      <FlightHud />
    </main>
  );
}

export default App;
