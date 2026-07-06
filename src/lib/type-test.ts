import type { Database } from "./types";

// Test: Does Database['public']['Tables']['gifts'] exist and have Insert?
type TestTable = Database['public']['Tables']['gifts'];
type TestInsert = TestTable['Insert'];
type TestRow = TestTable['Row'];

// Test: Does Database['public'] extend { Tables: Record<string, any> }?
type CheckSchema = Database['public'] extends { Tables: Record<string, { Row: any; Insert: any; Update: any; Relationships: any }> } ? true : false;

export type { TestTable, TestInsert, TestRow, CheckSchema };
