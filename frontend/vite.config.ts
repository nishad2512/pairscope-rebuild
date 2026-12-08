import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

const proxy = { "/api": "http://127.0.0.1:3000" };

export default defineConfig({
    plugins: [tailwindcss()],
    resolve: { alias: { "@": new URL("./src", import.meta.url).pathname } },
    server: { proxy },
    preview: { proxy },
});
