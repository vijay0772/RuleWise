import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	// Ensure Turbopack treats this folder as the workspace root
	turbopack: {
		root: process.cwd(),
	},
};

export default nextConfig;
