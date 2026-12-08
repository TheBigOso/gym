// Replaces process.env.EXPO_PUBLIC_TEST_BUILD with its value at build time in EVERY bundle, the web server
// bundle included (Expo inlines EXPO_PUBLIC_ variables only in client bundles). The minifier then drops the
// test-only branches and their require() calls, so no test code ships in a release (GYM-93.3).
module.exports = function inlineTestFlag({ types: t }) {
  return {
    name: 'inline-test-build-flag',
    visitor: {
      MemberExpression(path) {
        if (!path.matchesPattern('process.env.EXPO_PUBLIC_TEST_BUILD')) return;
        if (path.parentPath.isAssignmentExpression() && path.parent.left === path.node) return;
        path.replaceWith(t.stringLiteral(process.env.EXPO_PUBLIC_TEST_BUILD ?? ''));
      },
    },
  };
};
