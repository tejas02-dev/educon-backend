// drizzle/migrate.js
import { migrate } from "drizzle-orm/mysql2/migrator";
import  db  from "./index.js"; // <-- your drizzle db connection

await migrate(db, { migrationsFolder: "./drizzle" });
console.log("✅ Migrations applied!");
