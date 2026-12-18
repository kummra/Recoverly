// ESLint 8.57 reads this flat config. The old .eslintrc.json (`extends: next/core-web-vitals`) stopped working
// when eslint-config-next 16 moved to flat configs: on a fresh clone it crashed with a circular-config error.
import nextVitals from "eslint-config-next/core-web-vitals";

export default [
  ...nextVitals,
  {
    ignores: [".next/**", "node_modules/**", "out/**", "build/**", "coverage/**", "next-env.d.ts", ".claude/**", "legacy recoverly backup/**"]
  },
  {
    // Two newer React Compiler rules that flag a pattern this app uses on purpose: reading the browser's storage
    // after the first render, so the server's markup and the browser's first render match (otherwise React
    // reports a hydration mismatch). The classic rules (rules-of-hooks, exhaustive-deps) stay on.
    rules: {
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/refs": "off"
    }
  }
];
