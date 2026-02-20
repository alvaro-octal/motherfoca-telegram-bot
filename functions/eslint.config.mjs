// @ts-check

import tseslint from 'typescript-eslint';
import globals from 'globals';
import js from '@eslint/js';

export default tseslint.config(
    {
        ignores: ['lib/**/*', 'eslint.config.mjs'],
    },
    js.configs.recommended,
    ...tseslint.configs.recommended,
    ...tseslint.configs.recommendedTypeChecked,
    {
        languageOptions: {
            globals: {
                ...globals.node,
                ...globals.es2021,
            },
        },
        rules: {
            quotes: ['error', 'single'],
            'object-curly-spacing': ['error', 'always'],
            indent: ['error', 4],
            'max-len': ['error', { code: 120 }],
            'quote-props': ['error', 'as-needed'],
            'require-jsdoc': 'off',
            'valid-jsdoc': 'off',
            '@typescript-eslint/no-unsafe-return': 'error',
            '@typescript-eslint/no-unsafe-argument': 'off',
        },
    },
    {
        files: ['**/*.ts'],
        languageOptions: {
            parser: tseslint.parser,
            parserOptions: {
                project: ['tsconfig.json', 'tsconfig.dev.json'],
            },
        },
    },
);
