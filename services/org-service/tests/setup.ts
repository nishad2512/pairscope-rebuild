import "reflect-metadata";
import { vi } from "vitest";

vi.mock("@/database/transaction-manager", () => ({ withTransaction: vi.fn() }));
