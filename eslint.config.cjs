// eslint.config.js
const rules = require('@litert/eslint-plugin-recommended-rules');

module.exports = [
    {
        ignores: ['**/abox/**'],
    },
    ...rules.typescript,
    {
        files: [
            '**/*.ts', // don't add `./` before the path
        ],
        languageOptions: {
            parserOptions: {
                project: 'tsconfig.json',
                tsconfigRootDir: __dirname,
            },
        },
        rules: {
            '@typescript-eslint/no-explicit-any': 'off',
            '@typescript-eslint/explicit-module-boundary-types': 'off',
            '@typescript-eslint/no-empty-function': 'off',
            '@typescript-eslint/no-this-alias': 'off',
            '@typescript-eslint/unbound-method': 'off',
            '@typescript-eslint/explicit-function-return-type': 'off',
            'max-lines': ['warn', 5000],
        }
    },
];
