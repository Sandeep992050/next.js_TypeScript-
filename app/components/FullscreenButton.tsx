import { Expand, Collapse } from "../icons";

interface Props {
  isFullscreen: boolean;
  onToggle: () => void;
}

export default function FullscreenButton({ isFullscreen, onToggle }: Props) {
  return (
    <button
      className="fullscreen-btn"
      onClick={onToggle}
      aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
    >
      {isFullscreen ? <Collapse /> : <Expand />}
    </button>
  );
}
