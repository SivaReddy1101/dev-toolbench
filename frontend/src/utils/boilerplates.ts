export type StackId =
  | 'react-vite'
  | 'nextjs'
  | 'node-api'
  | 'html-plain'
  | 'html-css-js'
  | 'python-fastapi'
  | 'python-cli'
  | 'go-api'
  | 'rust'
  | 'java-cli'
  | 'spring-boot'
  | 'c-cmake'
  | 'cpp-cmake'
  | 'dotnet-api'
  | 'chrome-ext';

export interface BoilerplateOptions {
  projectName: string;
  port: number;
  includeDocker: boolean;
  includeTests: boolean;
}

export interface BoilerplateFile {
  path: string;
  content: string;
}

export interface StackMeta {
  id: StackId;
  name: string;
  tagline: string;
  defaultPort: number;
  hasPort: boolean;
  hasDocker: boolean;
  hasTests: boolean;
}

export const STACKS: StackMeta[] = [
  { id: 'react-vite', name: 'React + Vite + TypeScript', tagline: 'Modern SPA starter with Vitest & strict TS', defaultPort: 5173, hasPort: true, hasDocker: true, hasTests: true },
  { id: 'nextjs', name: 'Next.js (App Router + TS)', tagline: 'Full-stack React framework with App Router & API route', defaultPort: 3000, hasPort: true, hasDocker: true, hasTests: false },
  { id: 'node-api', name: 'Node.js + Express + TypeScript', tagline: 'REST API with healthcheck, CORS, and Vitest', defaultPort: 3000, hasPort: true, hasDocker: true, hasTests: true },
  { id: 'html-plain', name: 'HTML Boilerplate', tagline: 'Minimal clean HTML starter template', defaultPort: 8080, hasPort: false, hasDocker: false, hasTests: false },
  { id: 'html-css-js', name: 'HTML5 + CSS + JavaScript', tagline: 'Semantic HTML5 starter with header/main/footer, CSS, and JS', defaultPort: 8080, hasPort: false, hasDocker: true, hasTests: false },
  { id: 'python-fastapi', name: 'Python FastAPI + Pytest', tagline: 'Async Python API with Pydantic & uvicorn', defaultPort: 8000, hasPort: true, hasDocker: true, hasTests: true },
  { id: 'python-cli', name: 'Python CLI / Package', tagline: 'Modern pyproject.toml package with argparse & pytest', defaultPort: 8000, hasPort: false, hasDocker: false, hasTests: true },
  { id: 'go-api', name: 'Go REST API (net/http)', tagline: 'Zero-dependency Go HTTP service with tests', defaultPort: 8080, hasPort: true, hasDocker: true, hasTests: true },
  { id: 'rust', name: 'Rust CLI / Service (Cargo)', tagline: 'Cargo workspace with main.rs and unit tests', defaultPort: 8080, hasPort: false, hasDocker: true, hasTests: true },
  { id: 'java-cli', name: 'Java 21 (Maven CLI)', tagline: 'Plain Java Maven project with JUnit 5 test', defaultPort: 8080, hasPort: false, hasDocker: true, hasTests: true },
  { id: 'spring-boot', name: 'Java Spring Boot (Maven)', tagline: 'Spring Boot 3 REST controller + pom.xml', defaultPort: 8080, hasPort: true, hasDocker: true, hasTests: false },
  { id: 'c-cmake', name: 'C17 (CMake + Makefile)', tagline: 'Portable C starter with CMakeLists.txt, Makefile, and assert test', defaultPort: 8080, hasPort: false, hasDocker: true, hasTests: true },
  { id: 'cpp-cmake', name: 'C++20 (CMake)', tagline: 'Modern C++20 starter with CMakeLists.txt, header, and test', defaultPort: 8080, hasPort: false, hasDocker: true, hasTests: true },
  { id: 'dotnet-api', name: 'ASP.NET Core Minimal API', tagline: '.NET 8 minimal API + .csproj', defaultPort: 5000, hasPort: true, hasDocker: false, hasTests: false },
  { id: 'chrome-ext', name: 'Chrome Extension (MV3)', tagline: 'Manifest V3 extension with popup & service worker', defaultPort: 3000, hasPort: false, hasDocker: false, hasTests: false },
];

export function slugifyProject(name: string): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'my-app';
}

function pascalCase(slug: string): string {
  return slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join('');
}

function readme(title: string, runCmd: string, testCmd?: string): string {
  return `# ${title}\n\n## Run\n\n\`\`\`bash\n${runCmd}\n\`\`\`\n${testCmd ? `\n## Test\n\n\`\`\`bash\n${testCmd}\n\`\`\`\n` : ''}`;
}

export function generateBoilerplate(
  stack: StackId,
  opts: BoilerplateOptions,
): BoilerplateFile[] {
  const slug = slugifyProject(opts.projectName);
  // Python packages and Rust crates can't start with a digit.
  const pkgPy = slug.replace(/-/g, '_').replace(/^(\d)/, 'app_$1');
  // The name is dropped into source strings (Java, Rust, TS, HTML): leave out characters
  // that would end a string or start markup there.
  const title = opts.projectName.replace(/["'`\\<>{}$&]/g, '').trim() || slug;
  const pascal = pascalCase(slug);
  const port = Number.isFinite(opts.port) && opts.port > 0 ? Math.floor(opts.port) : 3000;
  const files: BoilerplateFile[] = [];

  switch (stack) {
    case 'react-vite': {
      files.push(
        {
          path: 'package.json',
          content: JSON.stringify(
            {
              name: slug,
              private: true,
              version: '0.1.0',
              type: 'module',
              scripts: {
                dev: `vite --port ${port}`,
                build: 'tsc -b && vite build',
                ...(opts.includeTests ? { test: 'vitest run' } : {}),
              },
              dependencies: { react: '^19.0.0', 'react-dom': '^19.0.0' },
              devDependencies: {
                '@types/react': '^19.0.0',
                '@types/react-dom': '^19.0.0',
                '@vitejs/plugin-react': '^4.3.4',
                typescript: '~5.7.2',
                vite: '^6.0.5',
                ...(opts.includeTests ? { vitest: '^3.0.0' } : {}),
              },
            },
            null,
            2,
          ),
        },
        {
          path: 'tsconfig.json',
          content: JSON.stringify(
            {
              compilerOptions: {
                target: 'ES2022',
                lib: ['ES2022', 'DOM', 'DOM.Iterable'],
                module: 'ESNext',
                moduleResolution: 'bundler',
                jsx: 'react-jsx',
                strict: true,
                noEmit: true,
              },
              include: ['src'],
            },
            null,
            2,
          ),
        },
        {
          path: 'vite.config.ts',
          content: `import { defineConfig } from 'vite';\nimport react from '@vitejs/plugin-react';\n\nexport default defineConfig({\n  plugins: [react()],\n  server: { port: ${port} },\n});\n`,
        },
        {
          path: 'index.html',
          content: `<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="UTF-8" />\n    <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n    <title>${title}</title>\n  </head>\n  <body>\n    <div id="root"></div>\n    <script type="module" src="/src/main.tsx"></script>\n  </body>\n</html>\n`,
        },
        {
          path: 'src/App.tsx',
          content: `import { useState } from 'react';\n\nexport function App() {\n  const [count, setCount] = useState(0);\n  return (\n    <main style={{ fontFamily: 'system-ui', padding: 24 }}>\n      <h1>${title}</h1>\n      <button onClick={() => setCount((c) => c + 1)}>Count: {count}</button>\n    </main>\n  );\n}\n`,
        },
        {
          path: 'src/main.tsx',
          content: `import { StrictMode } from 'react';\nimport { createRoot } from 'react-dom/client';\nimport { App } from './App';\n\ncreateRoot(document.getElementById('root')!).render(\n  <StrictMode>\n    <App />\n  </StrictMode>,\n);\n`,
        },
        { path: '.gitignore', content: `node_modules/\ndist/\n.env\n` },
        { path: 'README.md', content: readme(title, 'npm install && npm run dev', opts.includeTests ? 'npm test' : undefined) },
      );
      if (opts.includeTests) {
        files.push({
          path: 'src/App.test.ts',
          content: `import { describe, expect, it } from 'vitest';\n\ndescribe('smoke', () => {\n  it('works', () => {\n    expect(1 + 1).toBe(2);\n  });\n});\n`,
        });
      }
      if (opts.includeDocker) {
        files.push({
          path: 'Dockerfile',
          content: `FROM node:22-alpine AS build\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci\nCOPY . .\nRUN npm run build\n\nFROM nginx:alpine\nCOPY --from=build /app/dist /usr/share/nginx/html\nEXPOSE 80\n`,
        });
      }
      break;
    }

    case 'nextjs': {
      files.push(
        {
          path: 'package.json',
          content: JSON.stringify(
            {
              name: slug,
              private: true,
              version: '0.1.0',
              scripts: {
                dev: `next dev -p ${port}`,
                build: 'next build',
                start: `next start -p ${port}`,
              },
              dependencies: { next: '^15.1.0', react: '^19.0.0', 'react-dom': '^19.0.0' },
              devDependencies: { '@types/node': '^22.0.0', '@types/react': '^19.0.0', typescript: '^5.7.2' },
            },
            null,
            2,
          ),
        },
        {
          path: 'tsconfig.json',
          content: JSON.stringify(
            {
              compilerOptions: {
                target: 'ES2022',
                lib: ['dom', 'dom.iterable', 'esnext'],
                strict: true,
                noEmit: true,
                module: 'esnext',
                moduleResolution: 'bundler',
                jsx: 'preserve',
                plugins: [{ name: 'next' }],
              },
              include: ['next-env.d.ts', '**/*.ts', '**/*.tsx'],
              exclude: ['node_modules'],
            },
            null,
            2,
          ),
        },
        {
          path: 'src/app/layout.tsx',
          content: `export const metadata = { title: '${title}' };\n\nexport default function RootLayout({ children }: { children: React.ReactNode }) {\n  return (\n    <html lang="en">\n      <body>{children}</body>\n    </html>\n  );\n}\n`,
        },
        {
          path: 'src/app/page.tsx',
          content: `export default function HomePage() {\n  return (\n    <main style={{ fontFamily: 'system-ui', padding: 24 }}>\n      <h1>${title}</h1>\n      <p>Edit src/app/page.tsx to get started.</p>\n    </main>\n  );\n}\n`,
        },
        {
          path: 'src/app/api/health/route.ts',
          content: `import { NextResponse } from 'next/server';\n\nexport function GET() {\n  return NextResponse.json({ status: 'ok' });\n}\n`,
        },
        { path: '.gitignore', content: `node_modules/\n.next/\n.env*\n` },
        { path: 'README.md', content: readme(title, 'npm install && npm run dev') },
      );
      if (opts.includeDocker) {
        files.push({
          path: 'Dockerfile',
          content: `FROM node:22-alpine\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci\nCOPY . .\nRUN npm run build\nEXPOSE ${port}\nCMD ["npm", "start"]\n`,
        });
      }
      break;
    }

    case 'node-api': {
      files.push(
        {
          path: 'package.json',
          content: JSON.stringify(
            {
              name: slug,
              private: true,
              version: '0.1.0',
              type: 'module',
              scripts: {
                dev: 'tsx watch src/index.ts',
                build: 'tsc',
                start: 'node dist/index.js',
                ...(opts.includeTests ? { test: 'vitest run' } : {}),
              },
              dependencies: { cors: '^2.8.5', express: '^4.21.0' },
              devDependencies: {
                '@types/cors': '^2.8.17',
                '@types/express': '^5.0.0',
                '@types/node': '^22.0.0',
                tsx: '^4.19.0',
                typescript: '^5.7.2',
                ...(opts.includeTests ? { vitest: '^3.0.0' } : {}),
              },
            },
            null,
            2,
          ),
        },
        {
          path: 'tsconfig.json',
          content: JSON.stringify(
            {
              compilerOptions: {
                target: 'ES2022',
                module: 'NodeNext',
                moduleResolution: 'NodeNext',
                outDir: 'dist',
                rootDir: 'src',
                strict: true,
              },
              include: ['src'],
            },
            null,
            2,
          ),
        },
        {
          path: 'src/app.ts',
          content: `import express from 'express';\nimport cors from 'cors';\n\nexport const app = express();\napp.use(cors());\napp.use(express.json());\n\napp.get('/health', (_req, res) => {\n  res.json({ status: 'ok', service: '${slug}' });\n});\n`,
        },
        {
          path: 'src/index.ts',
          content: `import { app } from './app.js';\n\nconst port = Number(process.env.PORT || ${port});\napp.listen(port, () => {\n  console.log(\`Listening on http://127.0.0.1:\${port}\`);\n});\n`,
        },
        { path: '.gitignore', content: `node_modules/\ndist/\n.env\n` },
        { path: 'README.md', content: readme(title, 'npm install && npm run dev', opts.includeTests ? 'npm test' : undefined) },
      );
      if (opts.includeTests) {
        files.push({
          path: 'src/app.test.ts',
          content: `import { describe, expect, it } from 'vitest';\nimport { app } from './app.js';\n\ndescribe('app', () => {\n  it('exports express app', () => {\n    expect(app).toBeDefined();\n  });\n});\n`,
        });
      }
      if (opts.includeDocker) {
        files.push({
          path: 'Dockerfile',
          content: `FROM node:22-alpine\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci\nCOPY . .\nRUN npm run build\nEXPOSE ${port}\nCMD ["npm", "start"]\n`,
        });
      }
      break;
    }

    case 'python-fastapi': {
      files.push(
        {
          path: 'requirements.txt',
          content: `fastapi>=0.115.0\nuvicorn[standard]>=0.34.0\npydantic>=2.9.0\n${opts.includeTests ? 'pytest>=8.3.0\nhttpx>=0.28.0\n' : ''}`,
        },
        {
          path: `${pkgPy}/__init__.py`,
          content: '"""FastAPI application package."""\n',
        },
        {
          path: `${pkgPy}/main.py`,
          content: `from fastapi import FastAPI\nfrom pydantic import BaseModel\n\napp = FastAPI(title="${title}")\n\n\nclass Item(BaseModel):\n    name: str\n\n\n@app.get("/health")\ndef health() -> dict[str, str]:\n    return {"status": "ok"}\n\n\n@app.post("/items")\ndef create_item(item: Item) -> dict[str, str]:\n    return {"created": item.name}\n`,
        },
        { path: '.gitignore', content: `.venv/\n__pycache__/\n*.pyc\n.env\n` },
        { path: 'README.md', content: readme(title, `pip install -r requirements.txt && uvicorn ${pkgPy}.main:app --reload --port ${port}`, opts.includeTests ? 'pytest' : undefined) },
      );
      if (opts.includeTests) {
        files.push({
          path: 'tests/test_main.py',
          content: `from fastapi.testclient import TestClient\nfrom ${pkgPy}.main import app\n\nclient = TestClient(app)\n\n\ndef test_health():\n    res = client.get("/health")\n    assert res.status_code == 200\n    assert res.json() == {"status": "ok"}\n`,
        });
      }
      if (opts.includeDocker) {
        files.push({
          path: 'Dockerfile',
          content: `FROM python:3.12-slim\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install --no-cache-dir -r requirements.txt\nCOPY . .\nEXPOSE ${port}\nCMD ["uvicorn", "${pkgPy}.main:app", "--host", "0.0.0.0", "--port", "${port}"]\n`,
        });
      }
      break;
    }

    case 'python-cli': {
      files.push(
        {
          path: 'pyproject.toml',
          content: `[build-system]\nrequires = ["setuptools>=68"]\nbuild-backend = "setuptools.build_meta"\n\n[project]\nname = "${slug}"\nversion = "0.1.0"\nrequires-python = ">=3.11"\ndependencies = []\n\n[project.scripts]\n${slug} = "${pkgPy}.cli:main"\n`,
        },
        { path: `src/${pkgPy}/__init__.py`, content: '"""CLI package."""\n' },
        {
          path: `src/${pkgPy}/cli.py`,
          content: `import argparse\n\n\ndef greet(name: str) -> str:\n    return f"Hello, {name}!"\n\n\ndef main() -> None:\n    parser = argparse.ArgumentParser(prog="${slug}")\n    parser.add_argument("--name", default="world")\n    args = parser.parse_args()\n    print(greet(args.name))\n\n\nif __name__ == "__main__":\n    main()\n`,
        },
        { path: '.gitignore', content: `.venv/\n__pycache__/\ndist/\n*.egg-info/\n` },
        { path: 'README.md', content: readme(title, `pip install -e . && ${slug} --name Dev`, opts.includeTests ? 'pytest' : undefined) },
      );
      if (opts.includeTests) {
        files.push({
          path: 'tests/test_cli.py',
          content: `from ${pkgPy}.cli import greet\n\n\ndef test_greet():\n    assert greet("Alice") == "Hello, Alice!"\n`,
        });
      }
      break;
    }

    case 'go-api': {
      files.push(
        {
          path: 'go.mod',
          content: `module github.com/example/${slug}\n\ngo 1.23\n`,
        },
        {
          path: 'main.go',
          content: `package main\n\nimport (\n\t"encoding/json"\n\t"log"\n\t"net/http"\n)\n\nfunc healthHandler(w http.ResponseWriter, r *http.Request) {\n\tw.Header().Set("Content-Type", "application/json")\n\t_ = json.NewEncoder(w).Encode(map[string]string{"status": "ok"})\n}\n\nfunc main() {\n\tmux := http.NewServeMux()\n\tmux.HandleFunc("GET /health", healthHandler)\n\tlog.Println("Listening on :${port}")\n\tlog.Fatal(http.ListenAndServe(":${port}", mux))\n}\n`,
        },
        { path: '.gitignore', content: `bin/\n*.exe\n` },
        { path: 'README.md', content: readme(title, 'go run .', opts.includeTests ? 'go test ./...' : undefined) },
      );
      if (opts.includeTests) {
        files.push({
          path: 'main_test.go',
          content: `package main\n\nimport (\n\t"net/http"\n\t"net/http/httptest"\n\t"testing"\n)\n\nfunc TestHealthHandler(t *testing.T) {\n\treq := httptest.NewRequest(http.MethodGet, "/health", nil)\n\trec := httptest.NewRecorder()\n\thealthHandler(rec, req)\n\tif rec.Code != http.StatusOK {\n\t\tt.Fatalf("expected 200, got %d", rec.Code)\n\t}\n}\n`,
        });
      }
      if (opts.includeDocker) {
        files.push({
          path: 'Dockerfile',
          content: `FROM golang:1.23-alpine AS build\nWORKDIR /app\nCOPY go.mod ./\nCOPY . .\nRUN go build -o server .\n\nFROM alpine:3.20\nCOPY --from=build /app/server /server\nEXPOSE ${port}\nCMD ["/server"]\n`,
        });
      }
      break;
    }

    case 'rust': {
      files.push(
        {
          path: 'Cargo.toml',
          content: `[package]\nname = "${pkgPy}"\nversion = "0.1.0"\nedition = "2021"\n\n[dependencies]\n`,
        },
        {
          path: 'src/main.rs',
          content: `fn greet(name: &str) -> String {\n    format!("Hello, {name}!")\n}\n\nfn main() {\n    println!("{}", greet("${title}"));\n}\n${opts.includeTests ? `\n#[cfg(test)]\nmod tests {\n    use super::*;\n\n    #[test]\n    fn test_greet() {\n        assert_eq!(greet("Rust"), "Hello, Rust!");\n    }\n}\n` : ''}`,
        },
        { path: '.gitignore', content: `target/\n` },
        { path: 'README.md', content: readme(title, 'cargo run', opts.includeTests ? 'cargo test' : undefined) },
      );
      if (opts.includeDocker) {
        files.push({
          path: 'Dockerfile',
          content: `FROM rust:1.82-alpine AS build\nWORKDIR /app\nCOPY . .\nRUN cargo build --release\n\nFROM alpine:3.20\nCOPY --from=build /app/target/release/${pkgPy} /app-bin\nCMD ["/app-bin"]\n`,
        });
      }
      break;
    }

    case 'spring-boot': {
      files.push(
        {
          path: 'pom.xml',
          content: `<?xml version="1.0" encoding="UTF-8"?>\n<project xmlns="http://maven.apache.org/POM/4.0.0"\n         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"\n         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">\n  <modelVersion>4.0.0</modelVersion>\n  <parent>\n    <groupId>org.springframework.boot</groupId>\n    <artifactId>spring-boot-starter-parent</artifactId>\n    <version>3.4.0</version>\n  </parent>\n  <groupId>com.example</groupId>\n  <artifactId>${slug}</artifactId>\n  <version>0.1.0</version>\n  <properties><java.version>21</java.version></properties>\n  <dependencies>\n    <dependency><groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter-web</artifactId></dependency>\n    ${opts.includeTests ? '<dependency><groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter-test</artifactId><scope>test</scope></dependency>' : ''}\n  </dependencies>\n</project>\n`,
        },
        {
          path: `src/main/java/com/example/app/Application.java`,
          content: `package com.example.app;\n\nimport java.util.Map;\nimport org.springframework.boot.SpringApplication;\nimport org.springframework.boot.autoconfigure.SpringBootApplication;\nimport org.springframework.web.bind.annotation.GetMapping;\nimport org.springframework.web.bind.annotation.RestController;\n\n@SpringBootApplication\n@RestController\npublic class Application {\n  public static void main(String[] args) {\n    SpringApplication.run(Application.class, args);\n  }\n\n  @GetMapping("/health")\n  public Map<String, String> health() {\n    return Map.of("status", "ok");\n  }\n}\n`,
        },
        { path: 'src/main/resources/application.properties', content: `server.port=${port}\n` },
        { path: '.gitignore', content: `target/\n.idea/\n*.iml\n` },
        { path: 'README.md', content: readme(title, 'mvn spring-boot:run', opts.includeTests ? 'mvn test' : undefined) },
      );
      break;
    }

    case 'dotnet-api': {
      files.push(
        {
          path: `${pascal}.csproj`,
          content: `<Project Sdk="Microsoft.NET.Sdk.Web">\n  <PropertyGroup>\n    <TargetFramework>net8.0</TargetFramework>\n    <Nullable>enable</Nullable>\n    <ImplicitUsings>enable</ImplicitUsings>\n  </PropertyGroup>\n</Project>\n`,
        },
        {
          path: 'Program.cs',
          content: `var builder = WebApplication.CreateBuilder(args);\nvar app = builder.Build();\n\napp.MapGet("/health", () => Results.Ok(new { status = "ok" }));\n\napp.Run("http://127.0.0.1:${port}");\n`,
        },
        { path: '.gitignore', content: `bin/\nobj/\n` },
        { path: 'README.md', content: readme(title, 'dotnet run') },
      );
      break;
    }

    case 'html-plain': {
      files.push(
        {
          path: 'index.html',
          content: `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>${title}</title>\n</head>\n<body>\n  <h1>${title}</h1>\n  <p>Hello, world!</p>\n</body>\n</html>\n`,
        },
        {
          path: 'README.md',
          content: readme(title, 'Open index.html in your browser'),
        },
      );
      break;
    }

    case 'html-css-js': {
      files.push(
        {
          path: 'index.html',
          content: `<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="UTF-8" />\n    <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n    <meta name="description" content="${title}" />\n    <title>${title}</title>\n    <link rel="stylesheet" href="styles.css" />\n  </head>\n  <body>\n    <header class="container">\n      <h1>${title}</h1>\n    </header>\n    <main class="container">\n      <section>\n        <p>Edit <code>index.html</code>, <code>styles.css</code>, and <code>app.js</code> to get started.</p>\n        <button id="action-btn" type="button">Click me</button>\n        <p id="status" aria-live="polite"></p>\n      </section>\n    </main>\n    <footer class="container">\n      <small>&copy; ${new Date().getFullYear()} ${title}</small>\n    </footer>\n    <script src="app.js" defer></script>\n  </body>\n</html>\n`,
        },
        {
          path: 'styles.css',
          content: `:root {\n  --bg: #f8fafc;\n  --text: #0f172a;\n  --accent: #2563eb;\n}\n\n* { box-sizing: border-box; }\n\nbody {\n  margin: 0;\n  font-family: system-ui, -apple-system, sans-serif;\n  background: var(--bg);\n  color: var(--text);\n}\n\n.container {\n  max-width: 720px;\n  margin: 48px auto;\n  padding: 0 20px;\n}\n\nbutton {\n  padding: 8px 16px;\n  border: none;\n  border-radius: 6px;\n  background: var(--accent);\n  color: #fff;\n  cursor: pointer;\n}\n`,
        },
        {
          path: 'app.js',
          content: `let clicks = 0;\ndocument.getElementById('action-btn')?.addEventListener('click', () => {\n  clicks += 1;\n  const status = document.getElementById('status');\n  if (status) status.textContent = \`Clicked \${clicks} time(s)\`;\n});\n`,
        },
        { path: '.gitignore', content: `.DS_Store\nThumbs.db\n` },
        { path: 'README.md', content: readme(title, `npx serve . -l ${port}`) },
      );
      if (opts.includeDocker) {
        files.push({
          path: 'Dockerfile',
          content: `FROM nginx:alpine\nCOPY . /usr/share/nginx/html\nEXPOSE 80\n`,
        });
      }
      break;
    }

    case 'java-cli': {
      files.push(
        {
          path: 'pom.xml',
          content: `<?xml version="1.0" encoding="UTF-8"?>\n<project xmlns="http://maven.apache.org/POM/4.0.0"\n         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"\n         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">\n  <modelVersion>4.0.0</modelVersion>\n  <groupId>com.example</groupId>\n  <artifactId>${slug}</artifactId>\n  <version>0.1.0</version>\n  <properties>\n    <maven.compiler.source>21</maven.compiler.source>\n    <maven.compiler.target>21</maven.compiler.target>\n    <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>\n  </properties>\n  <dependencies>\n    ${opts.includeTests ? '<dependency><groupId>org.junit.jupiter</groupId><artifactId>junit-jupiter</artifactId><version>5.11.0</version><scope>test</scope></dependency>' : ''}\n  </dependencies>\n</project>\n`,
        },
        {
          path: 'src/main/java/com/example/App.java',
          content: `package com.example;\n\npublic class App {\n  public static String greet(String name) {\n    return "Hello, " + name + "!";\n  }\n\n  public static void main(String[] args) {\n    System.out.println(greet("${title}"));\n  }\n}\n`,
        },
        { path: '.gitignore', content: `target/\n.idea/\n*.iml\n*.class\n` },
        { path: 'README.md', content: readme(title, 'mvn compile exec:java -Dexec.mainClass="com.example.App"', opts.includeTests ? 'mvn test' : undefined) },
      );
      if (opts.includeTests) {
        files.push({
          path: 'src/test/java/com/example/AppTest.java',
          content: `package com.example;\n\nimport static org.junit.jupiter.api.Assertions.assertEquals;\nimport org.junit.jupiter.api.Test;\n\nclass AppTest {\n  @Test\n  void greetsName() {\n    assertEquals("Hello, Java!", App.greet("Java"));\n  }\n}\n`,
        });
      }
      if (opts.includeDocker) {
        files.push({
          path: 'Dockerfile',
          content: `FROM maven:3.9-eclipse-temurin-21 AS build\nWORKDIR /app\nCOPY . .\nRUN mvn -q package -DskipTests\n\nFROM eclipse-temurin:21-jre-alpine\nCOPY --from=build /app/target/*.jar /app.jar\nCMD ["java", "-jar", "/app.jar"]\n`,
        });
      }
      break;
    }

    case 'c-cmake': {
      files.push(
        {
          path: 'CMakeLists.txt',
          content: `cmake_minimum_required(VERSION 3.16)\nproject(${pkgPy} C)\n\nset(CMAKE_C_STANDARD 17)\nset(CMAKE_C_STANDARD_REQUIRED ON)\n\nadd_executable(${pkgPy} src/main.c)\n${opts.includeTests ? `\nenable_testing()\nadd_executable(${pkgPy}_test tests/test_main.c)\nadd_test(NAME basic_test COMMAND ${pkgPy}_test)\n` : ''}`,
        },
        {
          path: 'Makefile',
          content: `CC = gcc\nCFLAGS = -std=c17 -Wall -Wextra -O2\n\nall:\n\t$(CC) $(CFLAGS) src/main.c -o ${pkgPy}\n\nclean:\n\trm -f ${pkgPy} ${pkgPy}_test\n`,
        },
        {
          path: 'src/main.c',
          content: `#include <stdio.h>\n\nstatic int add(int a, int b) {\n    return a + b;\n}\n\nint main(void) {\n    printf("Hello from ${title}! 2 + 3 = %d\\n", add(2, 3));\n    return 0;\n}\n`,
        },
        { path: '.gitignore', content: `build/\n*.o\n${pkgPy}\n${pkgPy}_test\n` },
        { path: 'README.md', content: readme(title, `cmake -B build && cmake --build build && ./build/${pkgPy}`, opts.includeTests ? 'ctest --test-dir build --output-on-failure' : undefined) },
      );
      if (opts.includeTests) {
        files.push({
          path: 'tests/test_main.c',
          content: `#include <assert.h>\n\nstatic int add(int a, int b) {\n    return a + b;\n}\n\nint main(void) {\n    assert(add(2, 3) == 5);\n    return 0;\n}\n`,
        });
      }
      if (opts.includeDocker) {
        files.push({
          path: 'Dockerfile',
          content: `FROM gcc:14 AS build\nWORKDIR /app\nCOPY . .\nRUN gcc -std=c17 -O2 src/main.c -o /app-bin\n\nFROM debian:bookworm-slim\nCOPY --from=build /app-bin /app-bin\nCMD ["/app-bin"]\n`,
        });
      }
      break;
    }

    case 'cpp-cmake': {
      files.push(
        {
          path: 'CMakeLists.txt',
          content: `cmake_minimum_required(VERSION 3.20)\nproject(${pkgPy} CXX)\n\nset(CMAKE_CXX_STANDARD 20)\nset(CMAKE_CXX_STANDARD_REQUIRED ON)\n\nadd_executable(${pkgPy} src/main.cpp)\ntarget_include_directories(${pkgPy} PRIVATE include)\n${opts.includeTests ? `\nenable_testing()\nadd_executable(${pkgPy}_test tests/test_main.cpp)\ntarget_include_directories(${pkgPy}_test PRIVATE include)\nadd_test(NAME cpp_test COMMAND ${pkgPy}_test)\n` : ''}`,
        },
        {
          path: 'include/app.hpp',
          content: `#pragma once\n#include <string>\n\ninline std::string greet(const std::string& name) {\n    return "Hello, " + name + "!";\n}\n`,
        },
        {
          path: 'src/main.cpp',
          content: `#include <iostream>\n#include "app.hpp"\n\nint main() {\n    std::cout << greet("${title}") << '\\n';\n    return 0;\n}\n`,
        },
        { path: '.gitignore', content: `build/\n*.o\n*.obj\n` },
        { path: 'README.md', content: readme(title, `cmake -B build && cmake --build build && ./build/${pkgPy}`, opts.includeTests ? 'ctest --test-dir build --output-on-failure' : undefined) },
      );
      if (opts.includeTests) {
        files.push({
          path: 'tests/test_main.cpp',
          content: `#include <cassert>\n#include "app.hpp"\n\nint main() {\n    assert(greet("C++20") == "Hello, C++20!");\n    return 0;\n}\n`,
        });
      }
      if (opts.includeDocker) {
        files.push({
          path: 'Dockerfile',
          content: `FROM gcc:14 AS build\nWORKDIR /app\nCOPY . .\nRUN g++ -std=c++20 -O2 -Iinclude src/main.cpp -o /app-bin\n\nFROM debian:bookworm-slim\nCOPY --from=build /app-bin /app-bin\nCMD ["/app-bin"]\n`,
        });
      }
      break;
    }

    case 'chrome-ext': {
      files.push(
        {
          path: 'manifest.json',
          content: JSON.stringify(
            {
              manifest_version: 3,
              name: opts.projectName || slug,
              version: '0.1.0',
              description: 'Chrome Extension starter',
              action: { default_popup: 'popup.html' },
              background: { service_worker: 'background.js' },
              permissions: ['storage'],
            },
            null,
            2,
          ),
        },
        {
          path: 'popup.html',
          content: `<!doctype html>\n<html>\n  <body style="width:260px;font-family:system-ui;padding:12px">\n    <h3>${title}</h3>\n    <button id="ping">Ping</button>\n    <p id="out"></p>\n    <script src="popup.js"></script>\n  </body>\n</html>\n`,
        },
        {
          path: 'popup.js',
          content: `document.getElementById('ping')?.addEventListener('click', () => {\n  const out = document.getElementById('out');\n  if (out) out.textContent = 'Extension active!';\n});\n`,
        },
        {
          path: 'background.js',
          content: `chrome.runtime.onInstalled.addListener(() => {\n  console.log('${slug} installed');\n});\n`,
        },
        { path: 'README.md', content: readme(title, 'Load unpacked folder in chrome://extensions (Developer mode)') },
      );
      break;
    }
  }

  return files;
}
