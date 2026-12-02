const path = require('path');
/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: true,
  images: { remotePatterns: [{ protocol: 'https', hostname: 'picsum.photos' }] },
  webpack: (cfg) => {
    cfg.resolve.alias['@'] = path.resolve(__dirname, 'src');
    return cfg;
  }
};
