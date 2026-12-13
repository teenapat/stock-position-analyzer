import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TargetSimulator } from "@/components/calculator/TargetSimulator";

describe("TargetSimulator", () => {
  it("renders preset profit target row", () => {
    render(
      <TargetSimulator
        averageCost={100}
        shares={10}
        currentPrice={90}
        usdThb={35}
      />,
    );
    expect(screen.getByText(/Target Price Simulator/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Profit Target:/).length).toBeGreaterThan(0);
  });
});