const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// 优化Metro配置
config.resolver.watchFolders = [__dirname];
config.resolver.unstable_enableSymlinks = true;

// 禁用源映射以加快构建速度
config.minifyCode = true;

// 优化缓存
config.cacheStores = [
  new (require('metro-cache')).FileStore({
    root: require('path').join(__dirname, '.metro-cache'),
  }),
];

// 优化转译
config.transformer.minifierConfig = {
  keep_classnames: false,
  keep_fnames: false,
  mangle: {
    keep_classnames: false,
    keep_fnames: false,
  },
  output: {
    comments: false,
    ascii_only: true,
  },
};

module.exports = config;
