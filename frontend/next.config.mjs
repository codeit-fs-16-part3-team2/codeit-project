const nextConfig = {
  async rewrites() {
    const apiUrl = process.env.API_URL

    // 설정이 빠졌다면 잘못된 주소로 요청하지 않고 원인을 알립니다.
    if (!apiUrl) {
      throw new Error('API_URL에 백엔드 서버 주소를 설정해 주세요.')
    }

    return [
      {
        // 브라우저에서는 같은 출처의 /api로 요청합니다.
        source: '/api/:path*',

        // Next.js가 해당 요청을 백엔드로 전달합니다.
        destination: `${apiUrl}/api/:path*`,
      },
    ]
  },
}

export default nextConfig
