"use client";

import { useState } from "react";

export default function Description({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="desc-box">
      <p className={`desc-text${expanded ? " expanded" : ""}`}>{text}</p>
      <button
        type="button"
        className="desc-toggle"
        onClick={() => setExpanded((e) => !e)}
      >
        {expanded ? "Show less" : "Show more"}
      </button>
    </div>
  );
}
