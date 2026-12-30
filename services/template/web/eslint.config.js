import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist"] },
  {
    files: ["src/**/*.{ts,tsx}"],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "no-restricted-globals": ["error", { name: "fetch", message: "Place network calls in src/api/." }],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    // The upstream sidebar and mobile hook subscribe to browser events.
    ignores: ["src/components/ui/**", "src/hooks/use-mobile.ts"],
    rules: {
      // Dune-style guardrails: keep UI code deterministic and easy for agents to maintain.
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXOpeningElement[name.name=/^(button|select|input|textarea|label|progress|dialog)$/]",
          message: "Use the shadcn components in @/components/ui.",
        },
        {
          selector: "JSXOpeningElement[name.name=/^(Input|InputGroupInput|TextField)$/] > JSXAttribute[name.name='type'] Literal[value=/^(date|datetime-local|month|week|range|radio|checkbox)$/]",
          message: "Use DateField, DateRangeField or a shadcn control for the selected type.",
        },
        {
          selector:
            "CallExpression[callee.name='useEffect'], CallExpression[callee.property.name='useEffect']",
          message:
            "Avoid useEffect in UI code. Use TanStack Query for async data or derive state during render.",
        },
      ],
    },
  },
  {
    // Network boundary: only src/api/** may call fetch directly.
    files: ["src/api/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-globals": "off",
    },
  },
);
