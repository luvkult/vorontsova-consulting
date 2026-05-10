import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
    resolve: {
        alias: { "@": resolve(root, "src") },
    },
    test: {
        environment: "node",
        include: ["tests/unit/**/*.test.{ts,js}"],
        coverage: {
            provider: "v8",
            reporter: ["text", "html"],
            include: ["src/lib/**/*.{ts,js}"],
            exclude: ["src/lib/actions/**", "src/lib/db.ts", "src/lib/email.ts"],
        },
    },
});
