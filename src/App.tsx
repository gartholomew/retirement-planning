import { useState } from "react";
import { examplePlan } from "@/plan";
import { StartScreen } from "@/StartScreen";
import { Workspace } from "@/Workspace";

export function App() {
  const [exploringExample, setExploringExample] = useState(false);
  return exploringExample ? (
    <Workspace storedPlan={examplePlan} isExample />
  ) : (
    <StartScreen
      onExplore={() => {
        setExploringExample(true);
      }}
    />
  );
}
