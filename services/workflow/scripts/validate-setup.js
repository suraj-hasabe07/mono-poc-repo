#!/usr/bin/env node

/**
 * Validation script to ensure OpenAPI specification and generated code are properly configured
 */

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

console.log('🔍 Validating SDD Auth Management setup...\n');

// Check if OpenAPI spec exists and is valid
const specPath = 'auth-spec.yaml';
if (!fs.existsSync(specPath)) {
    console.error('❌ OpenAPI specification not found at:', specPath);
    process.exit(1);
}

try {
    const specContent = fs.readFileSync(specPath, 'utf8');
    const spec = yaml.load(specContent);

    console.log('✅ OpenAPI specification loaded successfully');
    console.log(`   Title: ${spec.info.title}`);
    console.log(`   Version: ${spec.info.version}`);
    console.log(`   Paths: ${Object.keys(spec.paths).join(', ')}`);
} catch (error) {
    console.error('❌ Invalid OpenAPI specification:', error.message);
    process.exit(1);
}

// Check generated server code
const serverPath = 'generated/server';
if (!fs.existsSync(serverPath)) {
    console.error('❌ Generated server code not found at:', serverPath);
    process.exit(1);
}

const requiredServerFiles = [
    'controllers/AuthenticationController.js',
    'controllers/UsersController.js',
    'services/AuthenticationService.js',
    'services/UsersService.js',
    'index.js',
    'package.json'
];

for (const file of requiredServerFiles) {
    const filePath = path.join(serverPath, file);
    if (!fs.existsSync(filePath)) {
        console.error('❌ Required server file not found:', filePath);
        process.exit(1);
    }
}

console.log('✅ Generated server code structure is valid');

// Check generated client code
const clientPath = 'generated/client';
if (!fs.existsSync(clientPath)) {
    console.error('❌ Generated client code not found at:', clientPath);
    process.exit(1);
}

const requiredClientFiles = [
    'api.ts',
    'base.ts',
    'configuration.ts',
    'index.ts'
];

for (const file of requiredClientFiles) {
    const filePath = path.join(clientPath, file);
    if (!fs.existsSync(filePath)) {
        console.error('❌ Required client file not found:', filePath);
        process.exit(1);
    }
}

console.log('✅ Generated client code structure is valid');

// Check project structure
const requiredDirs = ['src', 'tests'];
for (const dir of requiredDirs) {
    if (!fs.existsSync(dir)) {
        console.error('❌ Required directory not found:', dir);
        process.exit(1);
    }
}

console.log('✅ Project directory structure is valid');

// Check package.json
if (!fs.existsSync('package.json')) {
    console.error('❌ package.json not found');
    process.exit(1);
}

try {
    const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    const requiredScripts = ['generate', 'generate:server', 'generate:client', 'validate:spec'];

    for (const script of requiredScripts) {
        if (!packageJson.scripts[script]) {
            console.error('❌ Required script not found in package.json:', script);
            process.exit(1);
        }
    }

    console.log('✅ Package.json scripts are properly configured');
} catch (error) {
    console.error('❌ Invalid package.json:', error.message);
    process.exit(1);
}

console.log('\n🎉 All validation checks passed!');
console.log('\nNext steps:');
console.log('1. Run "npm run generate" to regenerate code from specification');
console.log('2. Run "npm run validate:spec" to validate OpenAPI specification');
console.log('3. Implement business logic in src/ directory');
console.log('4. Write tests in tests/ directory');