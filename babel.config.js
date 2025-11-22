module.exports = {
  presets: [
    [
      'module:@react-native/babel-preset',
      {
        unstable_transformProfile: 'hermes-stable',
      },
    ],
  ],
  plugins: [],
  env: {
    production: {
      plugins: ['transform-remove-console'],
    },
  },
};
