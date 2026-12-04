import { afterEach, beforeEach, expect, mock, test } from "bun:test";
import express from "express";
import mongoose from "mongoose";
import type { ApiResponse, UpdateProfileBody } from "../../shared/types";

const fakeUser = {
  _id: new mongoose.Types.ObjectId("507f1f77bcf86cd799439011"),
  name: "Original Name",
  email: "original@example.com",
  dept: "CSE",
  usn: undefined as string | undefined,
  password: "",
  save: mock(async () => undefined),
};

const findById = mock(async (_id: string): Promise<typeof fakeUser | null> => fakeUser);
const findOne = mock(
  async (_query: Record<string, unknown>): Promise<typeof fakeUser | null> => null
);

mock.module("../models/User", () => ({
  default: { findById, findOne },
}));

const { default: authRoutes } = await import("../routes/auth");
const app = express();
app.use(express.json());
app.use("/api", authRoutes);

let server: ReturnType<typeof app.listen> | undefined;
let profileUrl = "";

beforeEach(async () => {
  fakeUser.name = "Original Name";
  fakeUser.email = "original@example.com";
  fakeUser.dept = "CSE";
  fakeUser.usn = undefined;
  fakeUser.password = await Bun.password.hash("current-secret");
  fakeUser.save.mockClear();
  findById.mockResolvedValue(fakeUser);
  findOne.mockResolvedValue(null);

  server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server?.once("listening", resolve));
  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("Test API did not bind to a TCP port.");
  }
  profileUrl = `http://127.0.0.1:${address.port}/api/profile`;
});

afterEach(async () => {
  if (server) {
    await new Promise<void>((resolve, reject) => {
      server?.close((error) => (error ? reject(error) : resolve()));
    });
    server = undefined;
  }
});

function profileUpdate(overrides: Partial<UpdateProfileBody> = {}): UpdateProfileBody {
  return {
    id: fakeUser._id.toString(),
    currentPassword: "current-secret",
    name: " Updated Name ",
    email: "UPDATED@EXAMPLE.COM",
    dept: "ece",
    usn: " 1abc234 ",
    ...overrides,
  };
}

test("profile update verifies the current password and saves normalized profile data", async () => {
  const response = await fetch(profileUrl, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(profileUpdate({ newPassword: "new-secret" })),
  });
  const result = (await response.json()) as ApiResponse;

  expect(response.status).toBe(200);
  expect(result.user).toMatchObject({
    name: "Updated Name",
    email: "updated@example.com",
    dept: "ECE",
    usn: "1ABC234",
  });
  expect(result.user).not.toHaveProperty("password");
  expect(fakeUser.save).toHaveBeenCalledTimes(1);
  expect(await Bun.password.verify("new-secret", fakeUser.password)).toBe(true);
});

test("profile update rejects an incorrect current password", async () => {
  const response = await fetch(profileUrl, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(profileUpdate({ currentPassword: "wrong-secret" })),
  });

  expect(response.status).toBe(401);
  expect(fakeUser.save).not.toHaveBeenCalled();
});

test("profile update rejects an invalid email address", async () => {
  const response = await fetch(profileUrl, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(profileUpdate({ email: "not-an-email" })),
  });

  expect(response.status).toBe(400);
  expect(fakeUser.save).not.toHaveBeenCalled();
});

test("profile update rejects a USN already owned by another user", async () => {
  let lookupCount = 0;
  findOne.mockImplementation(async () => {
    lookupCount += 1;
    return lookupCount === 1 ? null : fakeUser;
  });

  const response = await fetch(profileUrl, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(profileUpdate()),
  });

  expect(response.status).toBe(409);
  expect(fakeUser.save).not.toHaveBeenCalled();
});
