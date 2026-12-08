module.exports = ({ config }) => {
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
