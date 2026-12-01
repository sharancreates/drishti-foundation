import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it } from "vitest";
import { App } from "../src/App";

describe("AppShell", () => {
  it("renders the persistent synthetic-data banner and switches language", () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    act(() => {
      root.render(<App />);
    });

    expect(container.textContent).toContain(
      "Synthetic cases. Outputs are simulated, not from a trained model."
    );
    expect(container.textContent).toContain("Data stays on this device.");

    const buttons = Array.from(container.querySelectorAll("button"));
    const hiBtn = buttons.find((b) => b.textContent === "हिन्दी");
    expect(hiBtn).toBeDefined();

    act(() => {
      hiBtn!.click();
    });

    expect(document.documentElement.lang).toBe("hi");
    expect(container.textContent).toContain("ये सिंथेटिक केस हैं।");

    const enBtn = buttons.find((b) => b.textContent === "English");
    act(() => {
      enBtn!.click();
    });
    expect(document.documentElement.lang).toBe("en");

    act(() => {
      root.unmount();
    });
    container.remove();
  });
});
