import { add } from "./engine/add";

export function App() {
  return (
    <main>
      <h1>Retirement planner</h1>
      <p>{add(2, 3)}</p>
    </main>
  );
}
