import { describe, expect, it } from "vitest";
import { useSession } from "./session";

describe("session store", () => {
  it("remembers the current project", () => {
    expect(useSession.getState().projectId).toBe(null);
    useSession.getState().setProject("fade-lab-bookings");
    expect(useSession.getState().projectId).toBe("fade-lab-bookings");
  });
});
