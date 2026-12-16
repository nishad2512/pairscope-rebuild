import type { db } from "@/config/db";

export type Database = typeof db;

export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

export type DatabaseExecutor = Pick<
    Database,
    "select" | "insert" | "update" | "delete"
>;
