const { existsSync } = require('node:fs');

module.exports = ({ config }) => {
  const googleServicesFile = process.env.PRESENSI_GOOGLE_SERVICES_FILE
    || (existsSync('./google-services.json') ? './google-services.json' : undefined);

  if (googleServicesFile) {
    config = {
      ...config,
      android: { ...config.android, googleServicesFile },
      extra: { ...config.extra, presensiPushEnabled: true },
    };
  }

  if (process.env.PRESENSI_ALLOW_HTTP !== '1') return config;

  return {
    ...config,
    ios: {
      ...config.ios,
      infoPlist: {
        ...config.ios?.infoPlist,
        NSAppTransportSecurity: { NSAllowsArbitraryLoads: true },
        NSLocalNetworkUsageDescription: 'Izinkan akses ke server presensi pengembangan di jaringan lokal.',
      },
    },
    plugins: [
      ...config.plugins,
      ['expo-build-properties', { android: { usesCleartextTraffic: true } }],
    ],
  };
};
