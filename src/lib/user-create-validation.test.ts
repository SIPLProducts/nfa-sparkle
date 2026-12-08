import { describe, expect, it } from "vitest";
import { validateCreateManagedUserInput } from "./user-admin.server";

const base = {
  USER_ID: "1008", FIRST_NAME: "Vinay", LAST_NAME: "Kumar", EMAIL: "v@example.com", STATUS: "ACTIVE",
  CONTACT: "9999999999", PASSWORD: "", CONFPWRD: "", ROLE: "custom_approver", EMP_ID: "", DEPT: "IT",
};

describe("Create User password", () => {
  it("allows creating a user without a password (set later from the welcome email)", () => {
    expect(() => validateCreateManagedUserInput(base)).not.toThrow();
  });

  it("still checks a password when one is entered", () => {
    expect(() => validateCreateManagedUserInput({ ...base, PASSWORD: "abc", CONFPWRD: "abc" })).toThrow("8-10");
    expect(() => validateCreateManagedUserInput({ ...base, PASSWORD: "abcd1234", CONFPWRD: "abcd1235" })).toThrow("do not match");
  });
});
