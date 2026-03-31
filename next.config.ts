/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    allowedRevalidateHeader: true,
  },
  async headers() {
    const origin = process.env.NEXT_PUBLIC_APP_URL ?? '*'
    return [
      {
        source: '/_next/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: origin },
        ],
      },
    ]
  },
}

export default nextConfig
