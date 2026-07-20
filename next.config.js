/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config) => {
    // pyodide ships its own wasm/data loading; keep webpack from trying to bundle it
    config.externals = [...(config.externals || []), 'pyodide'];
    return config;
  },
};

module.exports = nextConfig;
