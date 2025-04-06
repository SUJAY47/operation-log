// next.config.js
module.exports = {
    async headers() {
      return [
        {
          source: '/(.*)',
          headers: [
            {
              key: 'Server',
              value: 'Server', // Generic value
            },
            {
              key: 'X-Powered-By',
              value: '', // Remove this header
            },
          ],
        },
      ];
    },
  };