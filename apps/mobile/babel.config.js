module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
      'nativewind/babel',
    ],
    // react-native-worklets/plugin must be listed LAST.
    // Reanimated 4 moved its worklets transform to this package.
    plugins: ['react-native-worklets/plugin'],
  };
};
