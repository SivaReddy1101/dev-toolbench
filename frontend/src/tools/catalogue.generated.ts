// Generated from src/tools/*/*.ts by `npm run catalogue` (catalogue.test.ts). Do not edit by hand.
import type { ToolSummary } from './types';

export const CATALOGUE: ToolSummary[] = [
  {
    "id": "editorconfig-generator",
    "name": ".editorconfig Generator",
    "category": "Config File Generators",
    "description": "Create an .editorconfig so every editor uses the same indentation, line endings and charset, with sensible per-language overrides.",
    "keywords": [
      ".editorconfig File Maker",
      ".editorconfig generator",
      "editorconfig",
      "indent",
      "tabs",
      "spaces",
      "line endings",
      "config",
      "formatting"
    ],
    "kind": "text",
    "path": "./devops/editorconfig-generator.ts"
  },
  {
    "id": "env-generator",
    "name": ".env File Generator",
    "category": "Config File Generators",
    "description": "Generate clean .env and redacted .env.example files from KEY=VALUE pairs.",
    "keywords": [
      ".env File Maker",
      ".env & .env.example generator",
      "env",
      "dotenv",
      "secrets",
      "config",
      "environment",
      "redact"
    ],
    "kind": "text",
    "path": "./devops/env-generator.ts"
  },
  {
    "id": "env-json",
    "name": ".env to JSON Converter",
    "category": "Data Conversion",
    "description": "Convert between .env environment files and JSON objects.",
    "keywords": [
      ".env File ↔ JSON",
      ".env ↔ json",
      "env",
      "dotenv",
      "json",
      "environment",
      "variables",
      "config"
    ],
    "kind": "text",
    "path": "./convert/env-json.ts"
  },
  {
    "id": "gitignore-generator",
    "name": ".gitignore Generator",
    "category": "Config File Generators",
    "description": "Generate .gitignore files for Node, React, Python, Rust, Go, Java, .NET, OS, and IDEs.",
    "keywords": [
      ".gitignore File Maker",
      ".gitignore generator",
      "gitignore",
      "git",
      "ignore",
      "node",
      "python",
      "rust",
      "go",
      "java",
      "dotnet",
      "react"
    ],
    "kind": "text",
    "path": "./devops/gitignore-generator.ts"
  },
  {
    "id": "htaccess-generator",
    "name": ".htaccess Generator",
    "category": "Config File Generators",
    "description": "Generate Apache .htaccess rules for HTTPS redirects, SPA fallback routing, browser caching, and CORS.",
    "keywords": [
      "Apache .htaccess Maker",
      "apache .htaccess generator",
      "apache",
      "htaccess",
      "redirect",
      "https",
      "spa",
      "caching",
      "cors"
    ],
    "kind": "text",
    "path": "./devops/htaccess-generator.ts"
  },
  {
    "id": "properties-json",
    "name": ".properties to JSON Converter",
    "category": "Data Conversion",
    "description": "Convert between Java .properties files and JSON objects.",
    "keywords": [
      "Java .properties ↔ JSON",
      ".properties ↔ json",
      "properties",
      "java",
      "spring",
      "json",
      "config",
      "convert"
    ],
    "kind": "text",
    "path": "./convert/properties-json.ts"
  },
  {
    "id": "totp-generator",
    "name": "2FA Code Generator (TOTP)",
    "category": "Passwords, Tokens & Auth",
    "description": "Generate RFC 6238 Time-based One-Time Passwords (TOTP) from a Base32-encoded secret.",
    "keywords": [
      "totp 2fa generator",
      "totp",
      "2fa",
      "otp",
      "mfa",
      "authenticator",
      "rfc6238",
      "base32"
    ],
    "kind": "text",
    "path": "./security/totp-generator.ts"
  },
  {
    "id": "aes-cipher",
    "name": "AES Encryption & Decryption",
    "category": "Encryption & Keys",
    "description": "Encrypt and decrypt text using AES-GCM or AES-CBC with PBKDF2-SHA256 key derivation (Base64 salt:iv:ciphertext).",
    "keywords": [
      "Encrypt / Decrypt Text (AES)",
      "aes encrypt / decrypt",
      "aes",
      "gcm",
      "cbc",
      "encrypt",
      "decrypt",
      "cipher",
      "pbkdf2",
      "webcrypto"
    ],
    "kind": "text",
    "path": "./security/aes-cipher.ts"
  },
  {
    "id": "ai-request-builder",
    "name": "AI API Request Builder",
    "category": "AI Helpers",
    "description": "Write a ready-to-run cURL, Python or JavaScript request for Anthropic, OpenAI, Gemini or a local Ollama model from a prompt. Keys stay as environment variables.",
    "keywords": [
      "AI API Request Builder (cURL / Python / JS)",
      "ai api request builder",
      "ai",
      "llm",
      "api",
      "request",
      "curl",
      "anthropic",
      "claude",
      "openai",
      "gemini",
      "ollama",
      "messages",
      "chat"
    ],
    "kind": "text",
    "path": "./ai/ai-request-builder.ts"
  },
  {
    "id": "ai-cost-calculator",
    "name": "AI Cost Calculator",
    "category": "AI Helpers",
    "description": "Compare API costs across major LLMs and a custom editable pricing model.",
    "keywords": [
      "AI Usage Cost Calculator",
      "ai cost calculator",
      "ai",
      "cost",
      "pricing",
      "calculator",
      "openai",
      "claude",
      "gemini",
      "tokens",
      "budget"
    ],
    "kind": "text",
    "path": "./ai/ai-cost-calculator.ts"
  },
  {
    "id": "ai-tool-schema",
    "name": "AI Function Schema Generator",
    "category": "AI Helpers",
    "description": "Turn a sample JSON arguments object into a tool definition for the Anthropic Messages API, OpenAI function calling, or plain JSON Schema.",
    "keywords": [
      "AI Tool / Function Definition from JSON",
      "llm tool / function schema",
      "function calling",
      "tool use",
      "json schema",
      "openai",
      "anthropic",
      "claude",
      "tools",
      "llm",
      "structured output"
    ],
    "kind": "text",
    "path": "./ai/tool-schema.ts"
  },
  {
    "id": "model-compare",
    "name": "AI Model Comparison",
    "category": "AI Helpers",
    "description": "Compare AI models side by side: context window, max output, input and output price, and the cost of your own workload. Every cell is editable and your changes are saved in this browser.",
    "keywords": [
      "AI Model Comparison Table (price, context, output)",
      "llm comparison",
      "model pricing",
      "gpt vs claude",
      "gemini price",
      "context window",
      "token cost",
      "compare models"
    ],
    "kind": "custom",
    "path": "./ai/model-compare.ts"
  },
  {
    "id": "prompt-generator",
    "name": "AI Prompt Builder",
    "category": "AI Helpers",
    "description": "Build structured Role / Task / Constraints / Output-Format prompts for LLMs.",
    "keywords": [
      "prompt generator",
      "prompt",
      "generator",
      "llm",
      "system",
      "role",
      "task",
      "constraints",
      "template"
    ],
    "kind": "text",
    "path": "./ai/prompt-generator.ts"
  },
  {
    "id": "token-counter",
    "name": "AI Token Counter",
    "category": "AI Helpers",
    "description": "Count exact OpenAI tokens (o200k_base via gpt-tokenizer), estimated Claude/Gemini tokens, and text stats.",
    "keywords": [
      "token counter",
      "token",
      "tokenizer",
      "openai",
      "gpt",
      "claude",
      "gemini",
      "llm",
      "count",
      "bpe"
    ],
    "kind": "text",
    "path": "./ai/token-counter.ts"
  },
  {
    "id": "api-tester",
    "name": "API Tester",
    "category": "HTTP & APIs",
    "description": "Send HTTP requests, import a cURL command, and see the status, timing, headers and body (JSON as a table too). Works in the browser for APIs that allow it; the desktop app can reach any server.",
    "keywords": [
      "API Request Tester (like Postman)",
      "api",
      "http",
      "rest",
      "postman",
      "curl",
      "request",
      "response",
      "headers"
    ],
    "kind": "custom",
    "path": "./network/api-tester.ts"
  },
  {
    "id": "ascii-art",
    "name": "ASCII Art Text Generator",
    "category": "Characters & Symbols",
    "description": "Turn text into big ASCII-art letters for code comments, README files, terminal banners and logs. 35 FIGlet fonts; preview several at once.",
    "keywords": [
      "ASCII Art Text Banner (FIGlet)",
      "ascii art",
      "figlet",
      "text banner",
      "ascii text",
      "big letters",
      "terminal banner",
      "readme banner",
      "text to ascii",
      "toilet"
    ],
    "kind": "text",
    "path": "./text/ascii-art.ts"
  },
  {
    "id": "ascii-table",
    "name": "ASCII Table",
    "category": "Characters & Symbols",
    "description": "All 256 codes: control characters, printable ASCII and the extended 128–255 set (Windows-1252 or Latin-1), with decimal, hex, octal, binary, HTML code, escape sequence, Ctrl key and Windows Alt code. Search and click to copy.",
    "keywords": [
      "ASCII Table (0–255, with Extended Characters)",
      "ascii table",
      "ascii code",
      "extended ascii",
      "character codes",
      "alt codes",
      "windows-1252",
      "latin-1",
      "control characters",
      "hex",
      "binary",
      "octal",
      "decimal"
    ],
    "kind": "custom",
    "path": "./datetime/ascii-table.ts"
  },
  {
    "id": "boilerplate-dotnet-api",
    "name": "ASP.NET Core Minimal API Boilerplate",
    "category": "Tech Stack Boilerplates",
    "description": "Multi-file .NET 8 minimal API starter (.csproj + Program.cs) with ZIP download.",
    "keywords": [
      "boilerplate",
      "starter",
      "template",
      "dotnet",
      "csharp",
      "c#",
      "aspnet",
      "api"
    ],
    "kind": "custom",
    "path": "./boilerplates/dotnet-api.ts"
  },
  {
    "id": "aspect-ratio",
    "name": "Aspect Ratio Calculator",
    "category": "CSS & Colour",
    "description": "Simplify aspect ratios using GCD and compute target width or height.",
    "keywords": [
      "Aspect Ratio Calculator (16:9…)",
      "aspect ratio calculator",
      "aspect",
      "ratio",
      "gcd",
      "width",
      "height",
      "resolution",
      "css",
      "16:9"
    ],
    "kind": "text",
    "path": "./css/aspect-ratio.ts"
  },
  {
    "id": "barcode-generator",
    "name": "Barcode Generator",
    "category": "Barcodes, QR & Labels",
    "description": "Make 45+ barcode types (Code 128, EAN/UPC, GS1-128, SSCC, ITF-14, QR, Data Matrix, PDF417, Aztec, MaxiCode, postal…) with size, quiet zone, rotation, colour and text options, PNG/SVG download, a fact sheet and ready-to-print ZPL.",
    "keywords": [
      "Barcode Maker",
      "barcode generator",
      "gs1",
      "sscc",
      "itf-14",
      "upc",
      "codabar",
      "maxicode",
      "micro qr",
      "pharmacode",
      "postal",
      "svg",
      "labelary",
      "barcode",
      "code128",
      "ean13",
      "code39",
      "qr",
      "datamatrix",
      "pdf417",
      "aztec",
      "bwip"
    ],
    "kind": "custom",
    "path": "./images/barcode-generator.ts"
  },
  {
    "id": "base32",
    "name": "Base32 Encoder & Decoder",
    "category": "Encoding & Decoding",
    "description": "Encode UTF-8 text to RFC 4648 Base32 or decode Base32 back to text.",
    "keywords": [
      "Base32 Encode / Decode",
      "base32",
      "rfc4648",
      "encode",
      "decode"
    ],
    "kind": "text",
    "path": "./encoding/base32.ts"
  },
  {
    "id": "base64",
    "name": "Base64 Encoder & Decoder",
    "category": "Encoding & Decoding",
    "description": "Encode text to Base64 or decode Base64 back to UTF-8 text.",
    "keywords": [
      "Base64 Encode / Decode",
      "base64",
      "encode",
      "decode",
      "btoa",
      "atob",
      "urlsafe"
    ],
    "kind": "text",
    "path": "./encoding/base64.ts"
  },
  {
    "id": "base64-hex",
    "name": "Base64 to Hex Converter",
    "category": "Encoding & Decoding",
    "description": "Convert binary data between Base64 (or Base64URL) and hexadecimal, e.g. for keys, hashes and signatures.",
    "keywords": [
      "Base64 ↔ Hex",
      "base64",
      "hex",
      "hexadecimal",
      "bytes",
      "convert",
      "base64url",
      "key"
    ],
    "kind": "text",
    "path": "./encoding/base64-hex.ts"
  },
  {
    "id": "basic-auth",
    "name": "Basic Auth Header Generator",
    "category": "Passwords, Tokens & Auth",
    "description": "Build an HTTP \"Authorization: Basic …\" header from user:password, or decode one back. Runs locally.",
    "keywords": [
      "Basic Auth Header Encode / Decode",
      "basic auth header",
      "basic auth",
      "authorization",
      "header",
      "http",
      "base64",
      "credentials",
      "decode"
    ],
    "kind": "text",
    "path": "./network/basic-auth.ts"
  },
  {
    "id": "bcrypt-tool",
    "name": "Bcrypt Hash Generator & Checker",
    "category": "Passwords, Tokens & Auth",
    "description": "Generate bcrypt password hashes and verify passwords against existing hashes.",
    "keywords": [
      "Password Hash & Check (bcrypt)",
      "bcrypt hash & verify",
      "bcrypt",
      "password",
      "hash",
      "verify",
      "salt",
      "rounds",
      "cost"
    ],
    "kind": "text",
    "path": "./security/bcrypt-tool.ts"
  },
  {
    "id": "benchmark-stats",
    "name": "Benchmark Statistics Calculator",
    "category": "Numbers & Maths",
    "description": "Paste timings from several runs of two or more versions and get mean, median, min, max, standard deviation and p95 for each, ranked fastest first with how much slower the others are.",
    "keywords": [
      "Compare Benchmark Timings (Mean, Median, p95)",
      "benchmark builder",
      "benchmark",
      "timings",
      "performance",
      "mean",
      "median",
      "p95",
      "standard deviation",
      "compare"
    ],
    "kind": "text",
    "path": "./datetime/benchmark-stats.ts"
  },
  {
    "id": "bip39",
    "name": "BIP39 Recovery Phrase Generator",
    "category": "Encryption & Keys",
    "description": "Make a random 12–24 word BIP39 recovery phrase, check whether a phrase is valid (checksum), convert phrase ↔ entropy, and show the seed. Ten word lists. For learning and testing: never type a real wallet phrase into any website or tool.",
    "keywords": [
      "BIP39 Recovery Phrase (Mnemonic) Generator & Checker",
      "bip39",
      "mnemonic",
      "seed phrase",
      "recovery phrase",
      "wallet words",
      "12 words",
      "24 words",
      "entropy",
      "bip-39 checker"
    ],
    "kind": "text",
    "path": "./security/bip39.ts"
  },
  {
    "id": "blake2",
    "name": "BLAKE2 Hash Generator",
    "category": "Hashes",
    "description": "Compute BLAKE2b (512-bit) and BLAKE2s (256-bit) cryptographic digests.",
    "keywords": [
      "BLAKE2 Hash",
      "blake2b / blake2s hash",
      "blake2",
      "blake2b",
      "blake2s",
      "hash",
      "digest"
    ],
    "kind": "text",
    "path": "./hashes/blake2.ts"
  },
  {
    "id": "bullet-list",
    "name": "Bullet & Numbered List Generator",
    "category": "Characters & Symbols",
    "description": "Turn lines into a bulleted or numbered list (•, ◦, ▪, ✓, ☐, →, 1., a), (i), 1.1, Markdown, HTML <ul>). Indented lines become sub-points. Can also change one bullet style to another or remove bullets and numbers.",
    "keywords": [
      "Bullet Points & Numbered Lists (• 1. a. i.)",
      "bullet points",
      "bullet list",
      "numbered list",
      "dots",
      "add bullets",
      "remove bullets",
      "checkbox list",
      "outline numbering",
      "markdown list",
      "ul li"
    ],
    "kind": "text",
    "path": "./text/bullet-list.ts"
  },
  {
    "id": "boilerplate-c-cmake",
    "name": "C (CMake + Makefile) Boilerplate",
    "category": "Tech Stack Boilerplates",
    "description": "Multi-file C17 starter project with CMakeLists.txt, Makefile, src/main.c, and assert test.",
    "keywords": [
      "boilerplate",
      "starter",
      "template",
      "c",
      ".c",
      "main.c",
      "c program",
      "c17",
      "cmake",
      "makefile",
      "gcc"
    ],
    "kind": "custom",
    "path": "./boilerplates/c-cmake.ts"
  },
  {
    "id": "csharp-formatter",
    "name": "C#, C++, Go & Rust Formatter",
    "category": "Code Formatters",
    "description": "Fix indentation and brace placement in C#, C, C++, Go, Rust, Kotlin, Swift and Dart code: Allman (braces on own line, C# style) or K&R (same line). Strings and comments are kept exactly. It re-indents; it does not rewrap long lines.",
    "keywords": [
      "C# / C / C++ / Go / Rust Re-indent (Brace Languages)",
      "c# formatter",
      "csharp beautifier",
      "format c#",
      "c++ formatter",
      "go fmt",
      "rust formatter",
      "indent code",
      "allman",
      "k&r braces"
    ],
    "kind": "text",
    "path": "./formatters/csharp-formatter.ts"
  },
  {
    "id": "boilerplate-cpp-cmake",
    "name": "C++20 (CMake) Boilerplate",
    "category": "Tech Stack Boilerplates",
    "description": "Multi-file C++20 starter project with CMakeLists.txt, include/app.hpp, src/main.cpp, and tests.",
    "keywords": [
      "boilerplate",
      "starter",
      "template",
      "cpp",
      ".cpp",
      "main.cpp",
      "c++",
      "c++20",
      "cmake",
      "g++"
    ],
    "kind": "custom",
    "path": "./boilerplates/cpp-cmake.ts"
  },
  {
    "id": "math-evaluator",
    "name": "Calculator",
    "category": "Numbers & Maths",
    "description": "Work out maths expressions line by line: + - * / % ^, brackets, sqrt, sin, log, round, min/max, pi, e, factorial and variables (x = 5 on one line, x * 2 on the next).",
    "keywords": [
      "Calculator (Maths Expressions)",
      "math evaluator",
      "calculator",
      "expression",
      "calc",
      "sqrt",
      "sin",
      "log",
      "formula",
      "arithmetic"
    ],
    "kind": "text",
    "path": "./datetime/math-evaluator.ts"
  },
  {
    "id": "camera-recorder",
    "name": "Camera & Microphone Recorder",
    "category": "Device Tests",
    "description": "Take photos and record video (with or without sound) from your webcam, then download them. Everything stays on this computer.",
    "keywords": [
      "camera recorder",
      "webcam",
      "record video",
      "photo",
      "microphone",
      "mediarecorder"
    ],
    "kind": "custom",
    "path": "./browser/camera-recorder.ts"
  },
  {
    "id": "case-converter",
    "name": "Case Converter",
    "category": "Text Editing",
    "description": "Convert text between camelCase, snake_case, kebab-case, PascalCase, Title Case, UPPER CASE, lower case, and CONSTANT_CASE.",
    "keywords": [
      "Change Case (camelCase, snake_case…)",
      "case converter",
      "case",
      "camelCase",
      "snake_case",
      "kebab-case",
      "PascalCase",
      "Title Case",
      "CONSTANT_CASE"
    ],
    "kind": "text",
    "path": "./text/case-converter.ts"
  },
  {
    "id": "chinese-convert",
    "name": "Chinese Pinyin & Traditional Converter",
    "category": "Characters & Symbols",
    "description": "Convert Chinese characters to pinyin (with tone marks, tone numbers or no tones, initials only, or pinyin above each character), and convert Simplified ↔ Traditional Chinese (Taiwan, Hong Kong or standard) using OpenCC phrase dictionaries.",
    "keywords": [
      "Chinese → Pinyin & Simplified ↔ Traditional",
      "pinyin",
      "chinese to pinyin",
      "simplified to traditional",
      "traditional to simplified",
      "简体",
      "繁體",
      "opencc",
      "hanzi",
      "tone marks",
      "chinese converter"
    ],
    "kind": "text",
    "path": "./text/chinese-convert.ts"
  },
  {
    "id": "chmod-calculator",
    "name": "chmod Permission Calculator",
    "category": "Shell, Git & Scheduling",
    "description": "Convert between octal (e.g. 755), symbolic (e.g. rwxr-xr-x), and chmod commands.",
    "keywords": [
      "Linux File Permissions (chmod 755…)",
      "chmod permissions calculator",
      "chmod",
      "permissions",
      "octal",
      "symbolic",
      "unix",
      "linux",
      "rwx"
    ],
    "kind": "text",
    "path": "./devops/chmod-calculator.ts"
  },
  {
    "id": "boilerplate-chrome-ext",
    "name": "Chrome Extension (MV3) Boilerplate",
    "category": "Tech Stack Boilerplates",
    "description": "Multi-file Chrome Extension Manifest V3 starter with popup, service worker, and ZIP download.",
    "keywords": [
      "boilerplate",
      "starter",
      "template",
      "chrome",
      "extension",
      "mv3",
      "manifest"
    ],
    "kind": "custom",
    "path": "./boilerplates/chrome-ext.ts"
  },
  {
    "id": "legacy-ciphers",
    "name": "Classic Ciphers (Vigenère, XOR)",
    "category": "Encryption & Keys",
    "description": "Encrypt or decrypt using RC4, repeating-key XOR, or Vigenère. INSECURE — for legacy compatibility, education, and CTF challenges only.",
    "keywords": [
      "Old Ciphers (RC4, XOR, Vigenère)",
      "legacy ciphers (rc4 / xor / vigenère)",
      "rc4",
      "xor",
      "vigenere",
      "cipher",
      "legacy",
      "ctf",
      "insecure"
    ],
    "kind": "text",
    "path": "./security/legacy-ciphers.ts"
  },
  {
    "id": "code-to-image",
    "name": "Code Screenshot Generator",
    "category": "Images",
    "description": "Render code snippets in a styled macOS window card and export as PNG.",
    "keywords": [
      "Code Screenshot Maker",
      "code to image",
      "code",
      "image",
      "screenshot",
      "carbon",
      "macos",
      "snippet",
      "png"
    ],
    "kind": "custom",
    "path": "./images/code-to-image.ts"
  },
  {
    "id": "colour-blindness",
    "name": "Colour Blindness Simulator",
    "category": "CSS & Colour",
    "description": "See your palette as people with protanopia, deuteranopia, tritanopia and achromatopsia see it, as swatches and as a chart, and find out which colours become hard to tell apart.",
    "keywords": [
      "Check Colours for Colour-Blind Users",
      "colour-blindness simulator (colours)",
      "colour blind",
      "color blind",
      "color blindness",
      "accessibility",
      "a11y",
      "protanopia",
      "deuteranopia",
      "tritanopia",
      "achromatopsia",
      "palette",
      "chart colours"
    ],
    "kind": "custom",
    "path": "./css/colour-blindness.ts"
  },
  {
    "id": "colour-converter",
    "name": "Colour Converter & Contrast Checker",
    "category": "CSS & Colour",
    "description": "Paste or pick any colour and get HEX, HEX with alpha, RGB, RGBA, HSL, HSLA, HWB, HSV, CMYK, the nearest CSS name and code for Android, Swift and .NET. Set opacity, see it on light and dark, and check WCAG contrast against a background.",
    "keywords": [
      "Colour Converter (HEX, RGB, HSL) & Contrast Check",
      "colour converter & wcag contrast",
      "hex to rgb",
      "rgb to hex",
      "rgba",
      "hsla",
      "hsv",
      "hsb",
      "hwb",
      "cmyk",
      "colour",
      "color",
      "hex",
      "rgb",
      "hsl",
      "wcag",
      "contrast",
      "accessibility",
      "opacity",
      "alpha",
      "colour name"
    ],
    "kind": "custom",
    "path": "./css/colour-converter.ts"
  },
  {
    "id": "palette-generator",
    "name": "Colour Palette Generator",
    "category": "CSS & Colour",
    "description": "Press Space for new five-colour palettes and lock the colours you like, or start from one colour to see matching colours (complementary, analogous, triadic…) and a 50–950 tint and shade scale. Export as CSS variables, SCSS, Tailwind or JSON.",
    "keywords": [
      "Colour Palette from One Colour",
      "colour palette generator",
      "palette",
      "colour",
      "color",
      "scheme",
      "complementary",
      "analogous",
      "triadic",
      "tints",
      "shades",
      "tailwind",
      "design system"
    ],
    "kind": "custom",
    "path": "./css/palette-generator.ts"
  },
  {
    "id": "colour-picker",
    "name": "Colour Picker & Eyedropper",
    "category": "CSS & Colour",
    "description": "Pick a colour from anywhere on screen (eyedropper) or from an image, see it as HEX, RGB, HSL and CMYK, and extract the main colours of a picture with their percentages.",
    "keywords": [
      "Colour Picker, Eyedropper & Image Palette",
      "eyedropper",
      "color picker",
      "colour picker",
      "palette from image",
      "dominant colors",
      "extract colours",
      "hex"
    ],
    "kind": "custom",
    "path": "./images/colour-picker.ts"
  },
  {
    "id": "column-extractor",
    "name": "Column Extractor",
    "category": "Text Editing",
    "description": "Extract a specific 1-based column from delimited text.",
    "keywords": [
      "Pick Columns from Text / CSV",
      "column extractor",
      "column",
      "extract",
      "csv",
      "tsv",
      "delimiter",
      "cut",
      "field"
    ],
    "kind": "text",
    "path": "./text/column-extractor.ts"
  },
  {
    "id": "csp-generator",
    "name": "Content Security Policy Generator",
    "category": "HTTP & APIs",
    "description": "Build a Content-Security-Policy (CSP) HTTP header, HTML meta tag, or Nginx directive.",
    "keywords": [
      "Content Security Policy Header Maker",
      "content-security-policy generator",
      "csp",
      "content-security-policy",
      "security",
      "header",
      "xss",
      "http"
    ],
    "kind": "text",
    "path": "./network/csp-generator.ts"
  },
  {
    "id": "context-window",
    "name": "Context Window Checker",
    "category": "AI Helpers",
    "description": "Compare input token count against major LLM context windows (128k, 200k, 1M, 2M) and estimate API cost.",
    "keywords": [
      "Will My Text Fit? (Context Window & Cost)",
      "context window & cost checker",
      "context",
      "window",
      "128k",
      "200k",
      "1m",
      "2m",
      "tokens",
      "cost",
      "llm",
      "budget"
    ],
    "kind": "text",
    "path": "./ai/context-window.ts"
  },
  {
    "id": "crc32-adler32",
    "name": "CRC32 & Adler-32 Checksum",
    "category": "Hashes",
    "description": "Compute IEEE 802.3 CRC32 and RFC 1950 Adler-32 checksums of UTF-8 text.",
    "keywords": [
      "CRC32 / Adler-32 Checksum",
      "crc32 & adler-32 checksum",
      "crc32",
      "adler32",
      "checksum",
      "crc",
      "hash"
    ],
    "kind": "text",
    "path": "./hashes/crc32-adler32.ts"
  },
  {
    "id": "data-to-create-table",
    "name": "CREATE TABLE Generator (from JSON or CSV)",
    "category": "SQL",
    "description": "Infer column names, types and NULLs from sample JSON or CSV and write CREATE TABLE for PostgreSQL, MySQL, SQLite, SQL Server, Oracle or a BigQuery schema.",
    "keywords": [
      "JSON / CSV → SQL CREATE TABLE",
      "json / csv → create table",
      "create table",
      "ddl",
      "schema",
      "json",
      "csv",
      "infer",
      "bigquery",
      "table",
      "columns",
      "types"
    ],
    "kind": "text",
    "path": "./sql/data-to-create-table.ts"
  },
  {
    "id": "cron-tool",
    "name": "Cron Expression Generator & Explainer",
    "category": "Shell, Git & Scheduling",
    "description": "Build a cron schedule from simple choices or paste an existing one: see what it means field by field, the next run times in any time zone, and ready-to-paste crontab, Kubernetes and GitHub Actions lines.",
    "keywords": [
      "Cron Maker & Explainer (build, read, next runs)",
      "cron",
      "crontab",
      "cron expression",
      "cron builder",
      "cron generator",
      "cron parser",
      "explain cron",
      "schedule",
      "quartz",
      "next run",
      "every 5 minutes"
    ],
    "kind": "custom",
    "path": "./devops/cron-tool.ts"
  },
  {
    "id": "box-shadow",
    "name": "CSS Box Shadow Generator",
    "category": "CSS & Colour",
    "description": "Generate CSS box-shadow declarations with customizable offset, blur, spread, colour, and inset.",
    "keywords": [
      "CSS Shadow Maker",
      "css box shadow generator",
      "css",
      "box-shadow",
      "shadow",
      "elevation",
      "drop shadow"
    ],
    "kind": "text",
    "path": "./css/box-shadow.ts"
  },
  {
    "id": "css-clamp",
    "name": "CSS Clamp Calculator",
    "category": "CSS & Colour",
    "description": "Calculate fluid CSS clamp() values from min/max font sizes and viewport widths.",
    "keywords": [
      "Responsive Font Size (CSS clamp)",
      "css clamp() fluid typography",
      "css",
      "clamp",
      "fluid",
      "typography",
      "responsive",
      "viewport",
      "rem",
      "vw"
    ],
    "kind": "text",
    "path": "./css/css-clamp.ts"
  },
  {
    "id": "css-formatter",
    "name": "CSS Formatter & Minifier",
    "category": "Code Formatters",
    "description": "Format or minify CSS stylesheets.",
    "keywords": [
      "CSS Pretty Print / Beautify & Minify",
      "css formatter",
      "css",
      "format",
      "minify",
      "stylesheet",
      "beautify",
      "pretty"
    ],
    "kind": "text",
    "path": "./formatters/css-formatter.ts"
  },
  {
    "id": "css-gradient",
    "name": "CSS Gradient Generator",
    "category": "CSS & Colour",
    "description": "Design a linear, radial or conic gradient by eye: pick colours, drag stops along the bar, turn the angle dial or move the centre, start from a preset or a random one, paste an existing gradient, and copy the CSS or Tailwind class.",
    "keywords": [
      "CSS Gradient Maker",
      "css gradient generator",
      "css",
      "gradient",
      "linear",
      "radial",
      "conic",
      "background",
      "colour",
      "color",
      "tailwind"
    ],
    "kind": "custom",
    "path": "./css/css-gradient.ts"
  },
  {
    "id": "specificity-calculator",
    "name": "CSS Specificity Calculator",
    "category": "CSS & Colour",
    "description": "Calculate CSS selector specificity as (ID, Class/Attr/Pseudo-class, Element/Pseudo-element).",
    "keywords": [
      "Which CSS Rule Wins? (Specificity)",
      "css specificity calculator",
      "css",
      "specificity",
      "selector",
      "cascade",
      "weight",
      "id",
      "class"
    ],
    "kind": "text",
    "path": "./css/specificity-calculator.ts"
  },
  {
    "id": "css-unit-converter",
    "name": "CSS Unit Converter",
    "category": "CSS & Colour",
    "description": "Convert between px, rem, em, and pt with a configurable root font size.",
    "keywords": [
      "CSS Units Converter (px, rem, em, pt)",
      "css unit converter",
      "css",
      "unit",
      "px",
      "rem",
      "em",
      "pt",
      "converter",
      "font-size"
    ],
    "kind": "text",
    "path": "./css/css-unit-converter.ts"
  },
  {
    "id": "csv-to-insert",
    "name": "CSV to SQL INSERT Converter",
    "category": "SQL",
    "description": "Convert CSV data into SQL INSERT INTO statements.",
    "keywords": [
      "CSV → SQL INSERT",
      "csv to sql insert",
      "sql",
      "csv",
      "insert",
      "table",
      "import",
      "values"
    ],
    "kind": "text",
    "path": "./sql/csv-to-insert.ts"
  },
  {
    "id": "curl-to-code",
    "name": "cURL to Code Converter",
    "category": "HTTP & APIs",
    "description": "Convert cURL commands to Python requests, Go net/http, C# HttpClient, or Node axios.",
    "keywords": [
      "cURL → Code (Python, Go, C#…)",
      "curl to code generator",
      "curl",
      "python",
      "requests",
      "go",
      "golang",
      "csharp",
      "c#",
      "axios",
      "node",
      "codegen"
    ],
    "kind": "text",
    "path": "./network/curl-to-code.ts"
  },
  {
    "id": "curl-fetch",
    "name": "cURL to fetch() Converter",
    "category": "HTTP & APIs",
    "description": "Convert between cURL commands and JavaScript fetch() calls.",
    "keywords": [
      "cURL ↔ JavaScript fetch()",
      "curl <-> fetch() converter",
      "curl",
      "fetch",
      "http",
      "request",
      "javascript",
      "api"
    ],
    "kind": "text",
    "path": "./network/curl-fetch.ts"
  },
  {
    "id": "exchange-rate",
    "name": "Currency Converter",
    "category": "Numbers & Maths",
    "description": "Convert between currencies with European Central Bank reference rates (fetched only when you ask, then kept for offline use) or with a rate you type.",
    "keywords": [
      "Currency Exchange-Rate Calculator",
      "currency converter",
      "exchange rate",
      "usd to inr",
      "eur to usd",
      "forex",
      "fx"
    ],
    "kind": "custom",
    "path": "./datetime/exchange-rate.ts"
  },
  {
    "id": "date-difference",
    "name": "Date Difference Calculator",
    "category": "Date & Time",
    "description": "Calculate the difference between two dates (one per line) in years, months, days, hours, minutes, and seconds.",
    "keywords": [
      "Days Between Two Dates",
      "date difference calculator",
      "date",
      "difference",
      "duration",
      "interval",
      "age",
      "days",
      "between"
    ],
    "kind": "text",
    "path": "./datetime/date-difference.ts"
  },
  {
    "id": "date-format",
    "name": "Date Format Builder",
    "category": "Date & Time",
    "description": "Format a date with a pattern (yyyy-MM-dd HH:mm…), see common formats, and get the matching format codes for strftime, Java/.NET and JavaScript libraries.",
    "keywords": [
      "Date Format Builder (yyyy-MM-dd…)",
      "date format builder",
      "date",
      "format",
      "strftime",
      "pattern",
      "moment",
      "date-fns",
      "simpledateformat",
      "tostring",
      "datetime"
    ],
    "kind": "text",
    "path": "./datetime/date-format.ts"
  },
  {
    "id": "iso-date",
    "name": "Date Format Converter (ISO, RFC)",
    "category": "Date & Time",
    "description": "Parse any date string and output ISO 8601, RFC 2822, UTC, Unix seconds, and Unix milliseconds.",
    "keywords": [
      "Date in Every Format (ISO, RFC, Local)",
      "iso / rfc date formatter",
      "iso",
      "8601",
      "rfc",
      "2822",
      "date",
      "utc",
      "unix",
      "format"
    ],
    "kind": "text",
    "path": "./datetime/iso-date.ts"
  },
  {
    "id": "des-rabbit-cipher",
    "name": "DES, 3DES, Rabbit & RC4 Encryption",
    "category": "Encryption & Keys",
    "description": "Encrypt or decrypt with older ciphers still found in legacy systems: DES, Triple DES (3DES), Rabbit, RC4 and RC4-Drop (plus AES for comparison). Works with a passphrase (OpenSSL / CryptoJS “U2FsdGVkX1…” format) or a raw key and IV in hex. These ciphers are weak: use only to read or talk to old systems.",
    "keywords": [
      "DES / Triple DES / Rabbit / RC4 Encrypt & Decrypt",
      "des encrypt",
      "triple des",
      "3des",
      "tripledes",
      "rabbit cipher",
      "rc4",
      "rc4drop",
      "cryptojs",
      "openssl enc",
      "legacy encryption",
      "decrypt des"
    ],
    "kind": "text",
    "path": "./security/des-rabbit-cipher.ts"
  },
  {
    "id": "device-info",
    "name": "Device & Browser Info",
    "category": "Device Tests",
    "description": "Screen size, pixel ratio, browser, OS, language, time zone, CPU cores, memory, network, touch and colour-scheme details of this device.",
    "keywords": [
      "Device & Browser Information",
      "device information",
      "screen resolution",
      "viewport",
      "user agent",
      "pixel ratio",
      "browser info",
      "what is my browser"
    ],
    "kind": "custom",
    "path": "./browser/device-info.ts"
  },
  {
    "id": "network-diagnostics",
    "name": "DNS, Port & SSL Checker",
    "category": "IP & Network",
    "description": "Run DNS lookups, TCP port checks, TLS certificate inspection, and HTTP security header audits.",
    "keywords": [
      "DNS, Port, SSL & Header Checks",
      "network diagnostics",
      "dns",
      "port",
      "tcp",
      "tls",
      "ssl",
      "certificate",
      "security headers",
      "diagnostics"
    ],
    "kind": "custom",
    "path": "./network/network-diagnostics.ts"
  },
  {
    "id": "docker-compose-generator",
    "name": "Docker Compose Generator",
    "category": "Config File Generators",
    "description": "Generate compose.yml for web applications with optional PostgreSQL, Redis, and Nginx presets.",
    "keywords": [
      "Docker Compose File Maker",
      "docker compose generator",
      "docker",
      "compose",
      "yaml",
      "postgres",
      "redis",
      "nginx"
    ],
    "kind": "text",
    "path": "./devops/docker-compose-generator.ts"
  },
  {
    "id": "docker-run-to-compose",
    "name": "docker run to Compose Converter",
    "category": "Config File Generators",
    "description": "Convert a docker run CLI command into a structured compose.yml service definition.",
    "keywords": [
      "docker run Command → Compose File",
      "docker run to compose.yml",
      "docker",
      "run",
      "compose",
      "yaml",
      "convert",
      "cli"
    ],
    "kind": "text",
    "path": "./devops/docker-run-to-compose.ts"
  },
  {
    "id": "dockerfile-generator",
    "name": "Dockerfile Generator",
    "category": "Config File Generators",
    "description": "Generate production-ready multi-stage Dockerfiles for Node, Python, Go, or Static/Nginx apps.",
    "keywords": [
      "Dockerfile Maker",
      "multi-stage dockerfile generator",
      "docker",
      "dockerfile",
      "container",
      "multi-stage",
      "node",
      "python",
      "go",
      "nginx"
    ],
    "kind": "text",
    "path": "./devops/dockerfile-generator.ts"
  },
  {
    "id": "duplicate-finder",
    "name": "Duplicate Finder & Remover",
    "category": "Text Analysis & Compare",
    "description": "Paste a list once: get the list without duplicates AND a list of the duplicated values with how many times each appears, side by side.",
    "keywords": [
      "Find & Remove Duplicates (with Counts)",
      "duplicate finder & remover",
      "duplicate",
      "duplicates",
      "dedupe",
      "unique",
      "distinct",
      "count",
      "frequency",
      "occurrences",
      "repeated",
      "remove duplicates",
      "find duplicates",
      "list"
    ],
    "kind": "custom",
    "path": "./text/duplicate-finder.ts"
  },
  {
    "id": "remove-duplicate-lines",
    "name": "Duplicate Line Remover",
    "category": "Text Editing",
    "description": "Remove repeated lines keeping the first or last copy, or list only lines that appear once or only the duplicated ones.",
    "keywords": [
      "Remove Duplicate Lines",
      "duplicate",
      "dedupe",
      "unique",
      "distinct",
      "lines",
      "remove",
      "repeated"
    ],
    "kind": "text",
    "path": "./text/remove-duplicate-lines.ts"
  },
  {
    "id": "duration-converter",
    "name": "Duration Converter",
    "category": "Date & Time",
    "description": "Convert 5400 seconds, \"1h 30m\" or 01:30:00 into every other form: hh:mm:ss, readable text, ISO 8601, minutes, hours, days.",
    "keywords": [
      "Seconds ↔ Hours:Minutes:Seconds",
      "duration converter (seconds ↔ hh:mm:ss)",
      "duration",
      "seconds",
      "hh:mm:ss",
      "time",
      "convert",
      "minutes",
      "hours",
      "timespan",
      "elapsed"
    ],
    "kind": "text",
    "path": "./datetime/duration-converter.ts"
  },
  {
    "id": "email-normalizer",
    "name": "Email Address Normaliser",
    "category": "Text Analysis & Compare",
    "description": "Reduce email addresses to the inbox they really reach: removes +tags (and Yahoo -tags), Gmail dots, googlemail.com and case. Useful for spotting duplicate sign-ups.",
    "keywords": [
      "Email Address Normaliser (Find Same Inbox)",
      "email normalizer",
      "email",
      "normalize",
      "gmail dots",
      "plus addressing",
      "duplicate accounts",
      "canonical"
    ],
    "kind": "text",
    "path": "./text/email-normalizer.ts"
  },
  {
    "id": "text-extractor",
    "name": "Email, Link & IP Extractor",
    "category": "Text Analysis & Compare",
    "description": "Pull every email, URL, IP address, number, phone, UUID, date, hashtag or a custom regex / text-between-markers out of any text.",
    "keywords": [
      "Extract Emails, Links, IPs & More",
      "extract emails, urls, ips & more",
      "extract",
      "email",
      "url",
      "link",
      "ip",
      "scrape",
      "between",
      "substring",
      "regex",
      "harvest"
    ],
    "kind": "text",
    "path": "./text/text-extractor.ts"
  },
  {
    "id": "emoji-picker",
    "name": "Emoji Picker",
    "category": "Characters & Symbols",
    "description": "Search and copy every emoji by name, with skin tones. Shows each emoji’s code points and how to write it in HTML, JavaScript, Python, CSS and URLs.",
    "keywords": [
      "Emoji Picker & Codes (😀 → U+1F600)",
      "emoji",
      "emoji picker",
      "copy emoji",
      "emoji search",
      "emoji code",
      "unicode emoji",
      "skin tone",
      "emoji html code"
    ],
    "kind": "custom",
    "path": "./text/emoji-picker.ts"
  },
  {
    "id": "eta-calculator",
    "name": "ETA Calculator",
    "category": "Date & Time",
    "description": "Work out when a job will finish: total items, how many are already done, and the speed (items per minute, hour…). Gives time remaining and the finish time.",
    "keywords": [
      "Finish Time (ETA) Calculator",
      "eta calculator",
      "eta",
      "estimated time",
      "finish time",
      "progress",
      "remaining time",
      "throughput"
    ],
    "kind": "text",
    "path": "./datetime/eta-calculator.ts"
  },
  {
    "id": "excel-formula-generator",
    "name": "Excel Formula Generator",
    "category": "Code Generation",
    "description": "Generate Excel & Google Sheets formulas from Input → Expected Output examples, with both Classic and Excel 365 variants.",
    "keywords": [
      "excel",
      "formula",
      "sheets",
      "spreadsheet",
      "textbefore",
      "textafter",
      "substitute",
      "left",
      "mid",
      "if",
      "examples"
    ],
    "kind": "custom",
    "path": "./codegen/excel-formula-generator.ts"
  },
  {
    "id": "mock-data",
    "name": "Fake Data Generator",
    "category": "Generators & IDs",
    "description": "Generate realistic fake rows (names, emails, dates, prices…) as JSON, CSV, SQL INSERT or NDJSON. Same seed = same data.",
    "keywords": [
      "Fake Test Data Generator",
      "mock data generator",
      "mock",
      "fake",
      "faker",
      "test data",
      "dummy",
      "seed",
      "sample",
      "random data",
      "fixtures"
    ],
    "kind": "text",
    "path": "./generators/mock-data.ts"
  },
  {
    "id": "unicode-fonts",
    "name": "Fancy Text Generator",
    "category": "Characters & Symbols",
    "description": "Write text in Unicode “fonts” that work anywhere you can paste text (social posts, chat, names): bold, italic, script, gothic, outline, monospace, circled, squared, full-width, small caps, super/subscript, upside down, strikethrough, underline. Or turn such text back into plain letters.",
    "keywords": [
      "Fancy Text / Unicode Fonts (𝐁𝐨𝐥𝐝, 𝘐𝘵𝘢𝘭𝘪𝘤, 𝓢𝓬𝓻𝓲𝓹𝓽)",
      "fancy text",
      "unicode fonts",
      "bold text",
      "italic text",
      "cursive",
      "strikethrough text",
      "upside down text",
      "small caps",
      "instagram fonts",
      "linkedin bold",
      "superscript",
      "plain text from fancy"
    ],
    "kind": "text",
    "path": "./text/unicode-fonts.ts"
  },
  {
    "id": "favicon-generator",
    "name": "Favicon Generator",
    "category": "SEO & Website",
    "description": "Make favicon.ico (16/32/48), PNG icons up to 512, apple-touch-icon and site.webmanifest from an image or a letter or emoji, with the HTML tags to paste. Download all as ZIP.",
    "keywords": [
      "Favicon Generator (ICO, PNG, Apple, manifest)",
      "favicon",
      "ico",
      "apple touch icon",
      "web manifest",
      "site icon",
      "pwa icon"
    ],
    "kind": "custom",
    "path": "./images/favicon-generator.ts"
  },
  {
    "id": "file-hash",
    "name": "File Checksum Calculator",
    "category": "Hashes",
    "description": "Compute MD5, SHA-1, SHA-256, and SHA-512 checksums for any local file.",
    "keywords": [
      "File Checksum (MD5, SHA-256…)",
      "file hash calculator",
      "file",
      "hash",
      "checksum",
      "md5",
      "sha256",
      "sha512",
      "verify"
    ],
    "kind": "custom",
    "path": "./hashes/file-hash.ts"
  },
  {
    "id": "bom-detector",
    "name": "File Encoding & BOM Detector",
    "category": "Encoding & Decoding",
    "description": "Inspect text or hex bytes for BOM markers (UTF-8, UTF-16 LE/BE, UTF-32) and encoding stats.",
    "keywords": [
      "Detect File Encoding & BOM",
      "bom & encoding inspector",
      "bom",
      "utf8",
      "utf16",
      "utf32",
      "encoding",
      "ascii",
      "line endings"
    ],
    "kind": "text",
    "path": "./encoding/bom-detector.ts"
  },
  {
    "id": "data-size",
    "name": "File Size Converter (KB, MB, GB)",
    "category": "Numbers & Maths",
    "description": "Convert file and data sizes between bytes, KB/MB/GB (×1000), KiB/MiB/GiB (×1024) and bits, with the working shown step by step.",
    "keywords": [
      "File Size Converter (KB, MB, GB, GiB)",
      "data size converter",
      "data",
      "size",
      "bytes",
      "kb",
      "mb",
      "gb",
      "tb",
      "kib",
      "mib",
      "gib",
      "bits",
      "mbps",
      "storage",
      "1024",
      "1000",
      "disk"
    ],
    "kind": "custom",
    "path": "./datetime/data-size.ts"
  },
  {
    "id": "file-splitter",
    "name": "File Splitter & Joiner",
    "category": "Text Editing",
    "description": "Split a big file (CSV, log, SQL dump, any file) into parts by number of lines (keeping the CSV header in each), by size, or into N equal parts; download each or all as ZIP. Join parts back into the original file.",
    "keywords": [
      "File Splitter & Joiner (by Lines, Size or Parts)",
      "file splitter",
      "split csv",
      "split large file",
      "split by lines",
      "split by size",
      "join files",
      "merge parts",
      "chunk file"
    ],
    "kind": "custom",
    "path": "./text/file-splitter.ts"
  },
  {
    "id": "file-base64",
    "name": "File to Base64 Converter",
    "category": "Encoding & Decoding",
    "description": "Turn any file (PDF, ZIP, font, audio…) into Base64 or a data: URL, or paste Base64 to get the file back with its type detected and a preview.",
    "keywords": [
      "File ⇄ Base64 / Data URL (any file)",
      "base64 file",
      "file to base64",
      "base64 to file",
      "data url",
      "base64 pdf",
      "base64 decode file"
    ],
    "kind": "custom",
    "path": "./encoding/file-base64.ts"
  },
  {
    "id": "find-replace",
    "name": "Find & Replace",
    "category": "Text Editing",
    "description": "Replace text using one or many rules at once (\"old => new\" per line), with plain text or regex, whole words and case options.",
    "keywords": [
      "Find & Replace (Many at Once)",
      "find & replace (bulk)",
      "find",
      "replace",
      "search",
      "substitute",
      "bulk",
      "regex",
      "rename",
      "sed"
    ],
    "kind": "text",
    "path": "./text/find-replace.ts"
  },
  {
    "id": "flexbox-grid",
    "name": "Flexbox & Grid Playground",
    "category": "CSS & Colour",
    "description": "Build a Flexbox or CSS Grid layout with a live preview: change direction, wrapping, alignment, columns, rows and gaps, click a box to change just that item, start from common layouts, and copy the CSS and HTML.",
    "keywords": [
      "CSS Flexbox & Grid Layout Maker",
      "flexbox & grid css generator",
      "css",
      "flexbox",
      "flex",
      "grid",
      "layout",
      "container",
      "justify-content",
      "align-items",
      "grid-template-columns",
      "playground"
    ],
    "kind": "custom",
    "path": "./css/flexbox-grid.ts"
  },
  {
    "id": "git-cheatsheet",
    "name": "Git Cheat Sheet",
    "category": "Shell, Git & Scheduling",
    "description": "Everyday Git commands with what each does: set up, commit, branch, remote, history, undo, stash and tags. Type to filter.",
    "keywords": [
      "Git Commands Cheat Sheet",
      "git cheatsheet",
      "git",
      "commands",
      "undo commit",
      "stash",
      "rebase",
      "reset",
      "branch",
      "reflog"
    ],
    "kind": "text",
    "path": "./devops/git-cheatsheet.ts"
  },
  {
    "id": "conventional-commit",
    "name": "Git Commit Message Builder",
    "category": "Shell, Git & Scheduling",
    "description": "Build standardized Conventional Commit messages with type, scope, breaking changes, and body.",
    "keywords": [
      "conventional commit builder",
      "git",
      "commit",
      "conventional",
      "feat",
      "fix",
      "chore",
      "semver",
      "changelog"
    ],
    "kind": "text",
    "path": "./devops/conventional-commit.ts"
  },
  {
    "id": "github-actions-generator",
    "name": "GitHub Actions Workflow Generator",
    "category": "Config File Generators",
    "description": "Generate GitHub Actions CI workflow YAML for Node.js, Python, or Docker builds.",
    "keywords": [
      "GitHub Actions Workflow Maker",
      "github actions ci generator",
      "github",
      "actions",
      "ci",
      "cd",
      "workflow",
      "yaml",
      "node",
      "python",
      "docker"
    ],
    "kind": "text",
    "path": "./devops/github-actions-generator.ts"
  },
  {
    "id": "boilerplate-go-api",
    "name": "Go REST API Boilerplate",
    "category": "Tech Stack Boilerplates",
    "description": "Multi-file Go net/http REST API starter with go.mod, unit test, and Dockerfile.",
    "keywords": [
      "boilerplate",
      "starter",
      "template",
      "go",
      "golang",
      "api",
      "http"
    ],
    "kind": "custom",
    "path": "./boilerplates/go-api.ts"
  },
  {
    "id": "go-struct-tags",
    "name": "Go Struct Tag Generator",
    "category": "Code Generation",
    "description": "Add or replace json, yaml, db, xml, form and validate tags on every field of a Go struct, in snake_case, camelCase or kebab-case.",
    "keywords": [
      "Add Tags to Go Struct Fields (json, db…)",
      "go struct tag generator",
      "go",
      "golang",
      "struct",
      "tags",
      "json",
      "yaml",
      "db",
      "gorm",
      "omitempty"
    ],
    "kind": "text",
    "path": "./codegen/go-struct-tags.ts"
  },
  {
    "id": "graphql-formatter",
    "name": "GraphQL Formatter",
    "category": "Code Formatters",
    "description": "Format or minify GraphQL queries, mutations, and schema definitions.",
    "keywords": [
      "GraphQL Pretty Print & Minify",
      "graphql formatter",
      "graphql",
      "gql",
      "pretty",
      "beautify",
      "format",
      "minify",
      "query",
      "schema"
    ],
    "kind": "text",
    "path": "./formatters/graphql-formatter.ts"
  },
  {
    "id": "gzip-codec",
    "name": "GZip Compressor & Decompressor",
    "category": "Encoding & Decoding",
    "description": "Compress UTF-8 text to Base64-encoded GZip or decompress Base64 GZip back to text.",
    "keywords": [
      "GZip Compress / Decompress",
      "gzip",
      "compress",
      "decompress",
      "fflate",
      "base64",
      "zlib"
    ],
    "kind": "text",
    "path": "./encoding/gzip-codec.ts"
  },
  {
    "id": "hash-generator",
    "name": "Hash Generator (MD5, SHA-256)",
    "category": "Hashes",
    "description": "Compute MD5, SHA-1, SHA-256, and SHA-512 cryptographic digests of UTF-8 text.",
    "keywords": [
      "Text Hash (MD5, SHA-1, SHA-256, SHA-512)",
      "hash generator (md5 / sha-1 / sha-2)",
      "hash",
      "md5",
      "sha1",
      "sha256",
      "sha512",
      "digest",
      "checksum"
    ],
    "kind": "text",
    "path": "./hashes/hash-generator.ts"
  },
  {
    "id": "hash-identifier",
    "name": "Hash Type Identifier",
    "category": "Hashes",
    "description": "Guess which algorithm made a hash from its length and format: MD5, SHA-1/256/512, bcrypt, Argon2, crypt(3), NTLM and more. One per line.",
    "keywords": [
      "Which Hash Is This?",
      "hash identifier",
      "hash",
      "identify",
      "detect",
      "type",
      "md5",
      "sha",
      "bcrypt",
      "which hash",
      "analyzer"
    ],
    "kind": "text",
    "path": "./hashes/hash-identifier.ts"
  },
  {
    "id": "hex-dump",
    "name": "Hex Dump Viewer",
    "category": "Encoding & Decoding",
    "description": "Show text (or a loaded file) as a classic hexdump -C view: offset, hex bytes and printable characters.",
    "keywords": [
      "View Bytes as Hex (Hex Dump)",
      "hex dump viewer",
      "hexdump",
      "xxd",
      "hex",
      "bytes",
      "binary",
      "dump",
      "od"
    ],
    "kind": "text",
    "path": "./encoding/hex-dump.ts"
  },
  {
    "id": "invisible-chars",
    "name": "Hidden Character Finder",
    "category": "Text Analysis & Compare",
    "description": "Reveal spaces (·), tabs (→), LF (↵), CR (␍), and zero-width or control characters ([U+XXXX]).",
    "keywords": [
      "Show Hidden / Invisible Characters",
      "invisible character inspector",
      "invisible",
      "whitespace",
      "zero-width",
      "control",
      "hidden",
      "unicode"
    ],
    "kind": "text",
    "path": "./text/invisible-chars.ts"
  },
  {
    "id": "hmac-generator",
    "name": "HMAC Generator",
    "category": "Passwords, Tokens & Auth",
    "description": "Compute HMAC-SHA256, HMAC-SHA512, or HMAC-SHA1 message authentication codes.",
    "keywords": [
      "Signed Hash (HMAC)",
      "hmac generator",
      "hmac",
      "sha256",
      "sha512",
      "sha1",
      "hash",
      "mac",
      "signature",
      "auth"
    ],
    "kind": "text",
    "path": "./security/hmac-generator.ts"
  },
  {
    "id": "hosts-editor",
    "name": "Hosts File Editor",
    "category": "Shell, Git & Scheduling",
    "description": "View and edit the hosts file as a table: add, turn off or remove entries, check IPs and host names, then save (with a backup; Windows asks for permission) or download it.",
    "keywords": [
      "hosts file",
      "etc hosts",
      "drivers etc hosts",
      "local domain",
      "block site",
      "dns override",
      "127.0.0.1"
    ],
    "kind": "custom",
    "path": "./devops/hosts-editor.ts"
  },
  {
    "id": "boilerplate-html",
    "name": "HTML Boilerplate",
    "category": "Tech Stack Boilerplates",
    "description": "Minimal clean HTML starter template (index.html + README) with ZIP download.",
    "keywords": [
      "boilerplate",
      "starter",
      "template",
      "html",
      "webpage",
      "minimal"
    ],
    "kind": "custom",
    "path": "./boilerplates/html-plain.ts"
  },
  {
    "id": "html-entities",
    "name": "HTML Entity Encoder & Decoder",
    "category": "Encoding & Decoding",
    "description": "Escape or unescape HTML entities (&, <, >, \", ', and numeric &#...; / &#x...;).",
    "keywords": [
      "HTML Special Characters Encode / Decode (&amp;)",
      "html entities encode / decode",
      "html",
      "entities",
      "escape",
      "unescape",
      "amp",
      "lt",
      "gt"
    ],
    "kind": "text",
    "path": "./encoding/html-entities.ts"
  },
  {
    "id": "html-formatter",
    "name": "HTML Formatter & Minifier",
    "category": "Code Formatters",
    "description": "Format or minify HTML while preserving void tags like <br>, <img>, and <input>.",
    "keywords": [
      "HTML Pretty Print / Beautify & Minify",
      "html formatter",
      "html",
      "format",
      "minify",
      "pretty",
      "beautify",
      "tags"
    ],
    "kind": "text",
    "path": "./formatters/html-formatter.ts"
  },
  {
    "id": "data-to-html-table",
    "name": "HTML Table Generator",
    "category": "HTML, Markdown & Tables",
    "description": "Convert CSV, JSON arrays, or XML records into an HTML <table>.",
    "keywords": [
      "CSV / JSON / XML → HTML Table",
      "data → html table",
      "csv",
      "json",
      "xml",
      "html",
      "table",
      "convert"
    ],
    "kind": "text",
    "path": "./convert/data-to-html-table.ts"
  },
  {
    "id": "html-table-to-data",
    "name": "HTML Table to CSV & JSON",
    "category": "HTML, Markdown & Tables",
    "description": "Extract an HTML <table> into JSON, CSV, or XML.",
    "keywords": [
      "HTML Table → CSV / JSON",
      "html table → data",
      "html",
      "table",
      "json",
      "csv",
      "xml",
      "extract",
      "scrape"
    ],
    "kind": "text",
    "path": "./convert/html-table-to-data.ts"
  },
  {
    "id": "html-tag-remover",
    "name": "HTML Tag Remover",
    "category": "Encoding & Decoding",
    "description": "Strip HTML tags and decode basic HTML entities to plain text.",
    "keywords": [
      "Strip HTML Tags (Plain Text)",
      "html tag remover",
      "html",
      "strip",
      "tags",
      "plain text",
      "sanitize",
      "extract"
    ],
    "kind": "text",
    "path": "./encoding/html-tag-remover.ts"
  },
  {
    "id": "html-to-jsx",
    "name": "HTML to JSX Converter",
    "category": "HTML, Markdown & Tables",
    "description": "Convert HTML to React JSX (className, htmlFor, self-closing void tags, inline style objects).",
    "keywords": [
      "HTML → React JSX",
      "html → jsx",
      "html",
      "jsx",
      "react",
      "classname",
      "style",
      "convert"
    ],
    "kind": "text",
    "path": "./convert/html-to-jsx.ts"
  },
  {
    "id": "html-markdown",
    "name": "HTML to Markdown Converter",
    "category": "HTML, Markdown & Tables",
    "description": "Convert between HTML and Markdown using Turndown and Marked.",
    "keywords": [
      "HTML ↔ Markdown",
      "html",
      "markdown",
      "md",
      "turndown",
      "marked",
      "convert"
    ],
    "kind": "text",
    "path": "./convert/html-markdown.ts"
  },
  {
    "id": "boilerplate-html-css-js",
    "name": "HTML5 + CSS + JS Boilerplate",
    "category": "Tech Stack Boilerplates",
    "description": "Multi-file static web starter with semantic index.html, styles.css, app.js, and Dockerfile.",
    "keywords": [
      "boilerplate",
      "starter",
      "template",
      "html",
      "html5",
      "css",
      "javascript",
      "static",
      "web"
    ],
    "kind": "custom",
    "path": "./boilerplates/html-css-js.ts"
  },
  {
    "id": "http-headers-parser",
    "name": "HTTP Header Parser",
    "category": "HTTP & APIs",
    "description": "Paste raw request/response headers (from DevTools or curl -i) to get JSON, a tidy table, and a check of missing security headers.",
    "keywords": [
      "Read HTTP Headers (→ JSON)",
      "http headers parser",
      "http",
      "headers",
      "parse",
      "raw",
      "json",
      "curl -i",
      "security headers",
      "response"
    ],
    "kind": "text",
    "path": "./network/http-headers-parser.ts"
  },
  {
    "id": "http-status-lookup",
    "name": "HTTP Status Code Lookup",
    "category": "HTTP & APIs",
    "description": "Search and filter HTTP status codes (1xx-5xx) with descriptions.",
    "keywords": [
      "HTTP Status Codes (404, 500…)",
      "http status code reference",
      "http",
      "status",
      "code",
      "404",
      "500",
      "200",
      "rest",
      "api"
    ],
    "kind": "text",
    "path": "./network/http-status-lookup.ts"
  },
  {
    "id": "iban-validator",
    "name": "IBAN Validator",
    "category": "Numbers & Maths",
    "description": "Check bank account numbers (IBAN) for the right length and check digits, and split them into country, check digits and BBAN. One IBAN per line. Nothing leaves your computer.",
    "keywords": [
      "IBAN Validator & Parser",
      "iban validator",
      "iban",
      "bank account",
      "bban",
      "mod 97",
      "sepa",
      "swift"
    ],
    "kind": "text",
    "path": "./datetime/iban-validator.ts"
  },
  {
    "id": "image-crop",
    "name": "Image Cropper & Rotator",
    "category": "Images",
    "description": "Drag to crop an image to a free or fixed ratio (1:1, 16:9, 4:3…), rotate by 90°, flip, and save as PNG, JPEG, WebP or BMP.",
    "keywords": [
      "Crop, Rotate & Flip Image",
      "crop image",
      "rotate image",
      "flip image",
      "aspect ratio",
      "trim picture"
    ],
    "kind": "custom",
    "path": "./images/image-crop.ts"
  },
  {
    "id": "image-tools",
    "name": "Image Resizer & Converter",
    "category": "Images",
    "description": "Resize images, convert PNG/JPEG/WebP, extract dominant colours, and preview colour-blindness filters.",
    "keywords": [
      "Resize / Convert Images (PNG, JPG, WebP)",
      "image resize, convert & palette",
      "image",
      "resize",
      "convert",
      "png",
      "jpeg",
      "webp",
      "palette",
      "colors",
      "colours",
      "colorblind",
      "protanopia",
      "deuteranopia",
      "tritanopia"
    ],
    "kind": "custom",
    "path": "./images/image-tools.ts"
  },
  {
    "id": "image-base64",
    "name": "Image to Base64 Converter",
    "category": "Encoding & Decoding",
    "description": "Convert images to Base64 data URLs or preview Base64 strings as images.",
    "keywords": [
      "Image ↔ Base64",
      "image",
      "base64",
      "dataurl",
      "png",
      "svg",
      "preview"
    ],
    "kind": "custom",
    "path": "./encoding/image-base64.ts"
  },
  {
    "id": "ip-validator",
    "name": "IP Address Validator",
    "category": "IP & Network",
    "description": "Validate IPv4 and IPv6 addresses and classify them (loopback, private RFC 1918, link-local, public, etc.).",
    "keywords": [
      "Check IP Addresses (IPv4 / IPv6)",
      "ipv4 / ipv6 validator & classifier",
      "ip",
      "ipv4",
      "ipv6",
      "validate",
      "rfc1918",
      "private",
      "loopback",
      "link-local",
      "public"
    ],
    "kind": "text",
    "path": "./network/ip-validator.ts"
  },
  {
    "id": "ipv4-converter",
    "name": "IPv4 Address Converter",
    "category": "IP & Network",
    "description": "Show an IPv4 address as a decimal number, hex, binary, IPv6-mapped address and reverse-DNS name. Accepts dotted, decimal or 0x hex input.",
    "keywords": [
      "IPv4 Address Converter (Decimal, Hex, Binary, IPv6)",
      "ipv4 address converter",
      "ip to decimal",
      "ip to hex",
      "ip to binary",
      "ipv6 mapped",
      "reverse dns",
      "in-addr.arpa",
      "long ip"
    ],
    "kind": "text",
    "path": "./network/ipv4-converter.ts"
  },
  {
    "id": "ipv4-range-expander",
    "name": "IPv4 Range to CIDR Converter",
    "category": "IP & Network",
    "description": "Turn a start–end IPv4 range into the smallest set of CIDR blocks, or list every address in it. Also expands a CIDR into its range.",
    "keywords": [
      "IPv4 Range → CIDR Blocks / Address List",
      "ipv4 range expander",
      "range to cidr",
      "cidr",
      "ip list",
      "expand",
      "firewall",
      "allow list"
    ],
    "kind": "text",
    "path": "./network/ipv4-range.ts"
  },
  {
    "id": "ipv6-tools",
    "name": "IPv6 Expander & Shortener",
    "category": "IP & Network",
    "description": "Expand compressed IPv6 addresses to full 32-hex form or compress them according to RFC 5952.",
    "keywords": [
      "IPv6 Expand / Shorten",
      "ipv6 expand & compress",
      "ipv6",
      "expand",
      "compress",
      "rfc5952",
      "ip",
      "network"
    ],
    "kind": "text",
    "path": "./network/ipv6-tools.ts"
  },
  {
    "id": "ipv6-ula-generator",
    "name": "IPv6 ULA Prefix Generator",
    "category": "IP & Network",
    "description": "Generate a random RFC 4193 Unique Local Address prefix (fdxx:xxxx:xxxx::/48) for a private IPv6 network, with example subnets.",
    "keywords": [
      "IPv6 Private Network Prefix (ULA) Generator",
      "ipv6 ula generator",
      "ula",
      "unique local address",
      "rfc 4193",
      "fd00",
      "private ipv6",
      "subnet"
    ],
    "kind": "text",
    "path": "./network/ipv6-ula.ts"
  },
  {
    "id": "iso-duration",
    "name": "ISO Duration Parser",
    "category": "Date & Time",
    "description": "Parse ISO 8601 duration strings (e.g. P1Y2M3DT4H5M6S) into a human-readable breakdown and total seconds.",
    "keywords": [
      "Read ISO Durations (PT30M, P1D…)",
      "iso 8601 duration parser",
      "iso",
      "8601",
      "duration",
      "period",
      "time",
      "seconds",
      "parse"
    ],
    "kind": "text",
    "path": "./datetime/iso-duration.ts"
  },
  {
    "id": "boilerplate-java-cli",
    "name": "Java 21 (Maven) Boilerplate",
    "category": "Tech Stack Boilerplates",
    "description": "Multi-file plain Java 21 + Maven (pom.xml) + JUnit 5 starter project with ZIP download.",
    "keywords": [
      "boilerplate",
      "starter",
      "template",
      "java",
      "maven",
      "junit",
      "cli"
    ],
    "kind": "custom",
    "path": "./boilerplates/java-cli.ts"
  },
  {
    "id": "java-formatter",
    "name": "Java Formatter",
    "category": "Code Formatters",
    "description": "Format Java source (classes, records, generics, lambdas, annotations) with the Prettier Java plugin.",
    "keywords": [
      "Java Pretty Print (Prettier)",
      "java formatter",
      "java beautifier",
      "format java",
      "prettier java",
      "google java format"
    ],
    "kind": "text",
    "path": "./formatters/java-formatter.ts"
  },
  {
    "id": "boilerplate-spring-boot",
    "name": "Java Spring Boot Boilerplate",
    "category": "Tech Stack Boilerplates",
    "description": "Multi-file Spring Boot 3 + Maven (pom.xml) REST controller starter with ZIP download.",
    "keywords": [
      "boilerplate",
      "starter",
      "template",
      "java",
      "spring",
      "spring boot",
      "maven"
    ],
    "kind": "custom",
    "path": "./boilerplates/spring-boot.ts"
  },
  {
    "id": "js-minifier",
    "name": "JavaScript Formatter & Minifier",
    "category": "Code Formatters",
    "description": "Minify or format JavaScript and JSON-like code while preserving strings and regexes.",
    "keywords": [
      "JavaScript Pretty Print / Beautify & Minify",
      "js minifier & formatter",
      "js",
      "javascript",
      "pretty",
      "beautify",
      "minify",
      "format",
      "strip",
      "comments",
      "whitespace"
    ],
    "kind": "text",
    "path": "./formatters/js-minifier.ts"
  },
  {
    "id": "json-array-sorter",
    "name": "JSON Array Sorter",
    "category": "JSON Tools",
    "description": "Sort a JSON array by element value or by an object property.",
    "keywords": [
      "Sort a JSON Array",
      "json array sorter",
      "json",
      "array",
      "sort",
      "order",
      "property",
      "asc",
      "desc"
    ],
    "kind": "text",
    "path": "./json/json-array-sorter.ts"
  },
  {
    "id": "json-array-to-csv",
    "name": "JSON Array to CSV or Markdown Table",
    "category": "JSON Tools",
    "description": "Convert a JSON array of objects into a CSV file or Markdown table.",
    "keywords": [
      "JSON Array → CSV / Markdown Table",
      "json array to csv / markdown",
      "json",
      "csv",
      "markdown",
      "table",
      "array",
      "export",
      "convert"
    ],
    "kind": "text",
    "path": "./json/json-array-to-csv.ts"
  },
  {
    "id": "json-diff",
    "name": "JSON Compare (Diff)",
    "category": "JSON Tools",
    "description": "Compare two JSON documents structurally and highlight differences.",
    "keywords": [
      "Compare Two JSON Documents",
      "json compare / diff",
      "json",
      "diff",
      "compare",
      "delta"
    ],
    "kind": "custom",
    "path": "./json/json-diff.ts"
  },
  {
    "id": "llm-json-extractor",
    "name": "JSON Extractor for AI Replies",
    "category": "AI Helpers",
    "description": "Extract and parse valid JSON from markdown code fences or surrounding LLM prose.",
    "keywords": [
      "Pull JSON Out of an AI Reply",
      "llm json extractor",
      "llm",
      "json",
      "extract",
      "markdown",
      "fence",
      "parse",
      "cleanup",
      "ai"
    ],
    "kind": "text",
    "path": "./ai/llm-json-extractor.ts"
  },
  {
    "id": "json-formatter",
    "name": "JSON Formatter & Validator",
    "category": "JSON Tools",
    "description": "Format, minify, validate, and sort keys in JSON text.",
    "keywords": [
      "JSON Pretty Print / Beautify, Minify & Validate",
      "json formatter",
      "pretty json",
      "json beautifier",
      "json viewer",
      "pretty print",
      "json",
      "format",
      "pretty",
      "minify",
      "validate",
      "beautify",
      "lint"
    ],
    "kind": "text",
    "path": "./formatters/json-formatter.ts"
  },
  {
    "id": "json-key-extractor",
    "name": "JSON Key & Path Lister",
    "category": "JSON Tools",
    "description": "Extract all unique keys or dot-paths from a JSON document.",
    "keywords": [
      "List All Keys / Paths in JSON",
      "json key extractor",
      "json",
      "keys",
      "paths",
      "extract",
      "dot-path",
      "schema"
    ],
    "kind": "text",
    "path": "./json/json-key-extractor.ts"
  },
  {
    "id": "json-key-sorter",
    "name": "JSON Key Sorter",
    "category": "JSON Tools",
    "description": "Recursively sort all object keys in JSON ascending or descending.",
    "keywords": [
      "Sort JSON Keys A→Z",
      "json key sorter",
      "json",
      "sort",
      "keys",
      "alphabetical",
      "order",
      "asc",
      "desc"
    ],
    "kind": "text",
    "path": "./json/json-key-sorter.ts"
  },
  {
    "id": "jsonl-validator",
    "name": "JSON Lines Checker",
    "category": "JSON Tools",
    "description": "Validate each line of a JSON Lines (NDJSON) file and report line numbers for errors.",
    "keywords": [
      "Check JSON Lines File",
      "jsonl validator",
      "jsonl",
      "ndjson",
      "validate",
      "lint",
      "lines",
      "json"
    ],
    "kind": "text",
    "path": "./json/jsonl-validator.ts"
  },
  {
    "id": "jsonl-to-array",
    "name": "JSON Lines to JSON Array",
    "category": "JSON Tools",
    "description": "Convert JSON Lines (NDJSON) to a JSON array, or convert a JSON array to JSON Lines.",
    "keywords": [
      "JSON Lines → JSON Array",
      "jsonl to array",
      "jsonl",
      "ndjson",
      "json",
      "array",
      "convert",
      "lines"
    ],
    "kind": "text",
    "path": "./json/jsonl-to-array.ts"
  },
  {
    "id": "json-merge",
    "name": "JSON Merger",
    "category": "JSON Tools",
    "description": "Deep-merge two or more JSON objects separated by \"---\" or provided as a JSON array.",
    "keywords": [
      "Merge Two JSON Objects",
      "json deep merge",
      "json",
      "merge",
      "deep merge",
      "combine",
      "objects",
      "diff"
    ],
    "kind": "text",
    "path": "./codegen/json-merge.ts"
  },
  {
    "id": "json-schema-generator",
    "name": "JSON Schema Generator",
    "category": "JSON Tools",
    "description": "Generate a Draft-07 JSON Schema from sample JSON data.",
    "keywords": [
      "JSON → JSON Schema",
      "json schema generator",
      "json",
      "schema",
      "draft-07",
      "generate",
      "infer",
      "types"
    ],
    "kind": "text",
    "path": "./json/json-schema-generator.ts"
  },
  {
    "id": "json-schema-validator",
    "name": "JSON Schema Validator",
    "category": "JSON Tools",
    "description": "Validate JSON data against a JSON Schema (draft 4, 7, 2019-09 or 2020-12).",
    "keywords": [
      "Validate JSON Against a Schema",
      "json schema validator",
      "json",
      "schema",
      "validate",
      "lint",
      "check"
    ],
    "kind": "text",
    "path": "./json/json-schema-validator.ts"
  },
  {
    "id": "json-size-calculator",
    "name": "JSON Size Analyser",
    "category": "JSON Tools",
    "description": "Calculate raw bytes, minified bytes, key count, array count, and max depth of JSON.",
    "keywords": [
      "JSON Size & Biggest Parts",
      "json size calculator",
      "json",
      "size",
      "bytes",
      "depth",
      "keys",
      "arrays",
      "stats",
      "analyzer"
    ],
    "kind": "text",
    "path": "./json/json-size-calculator.ts"
  },
  {
    "id": "json-escape",
    "name": "JSON String Escape & Unescape",
    "category": "JSON Tools",
    "description": "Escape raw text for use inside a JSON string, or unescape a JSON-escaped string.",
    "keywords": [
      "JSON String Escape / Unescape",
      "json",
      "escape",
      "unescape",
      "string",
      "quotes",
      "newlines"
    ],
    "kind": "text",
    "path": "./json/json-escape.ts"
  },
  {
    "id": "json-table-viewer",
    "name": "JSON Table Viewer",
    "category": "JSON Tools",
    "description": "Paste JSON or JSON Lines and see it as a sortable, filterable table. Nested objects become columns (address.city) or open as their own table with one click. Copy any view as CSV.",
    "keywords": [
      "JSON Table Viewer (see JSON as a spreadsheet)",
      "json to table",
      "json viewer",
      "json grid",
      "table view",
      "json spreadsheet",
      "visualize json",
      "jsonl",
      "api response table"
    ],
    "kind": "custom",
    "path": "./json/json-table-viewer.ts"
  },
  {
    "id": "json-to-code",
    "name": "JSON to Classes & Types",
    "category": "Code Generation",
    "description": "Generate strongly-typed models, schemas, or DDL from JSON or YAML in 24 target languages (incl. io-ts, Objective-C, Haskell, Elm, Crystal, Pike).",
    "keywords": [
      "JSON / YAML → Code Types (TypeScript, C#, Java…)",
      "json / yaml to code",
      "json",
      "yaml",
      "codegen",
      "typescript",
      "zod",
      "python",
      "pydantic",
      "go",
      "rust",
      "java",
      "kotlin",
      "swift",
      "dart",
      "csharp",
      "prisma",
      "sql",
      "bigquery",
      "openai"
    ],
    "kind": "text",
    "path": "./codegen/json-to-code.ts"
  },
  {
    "id": "json-csv",
    "name": "JSON to CSV Converter",
    "category": "Data Conversion",
    "description": "Convert between JSON arrays and CSV with configurable delimiter and header options.",
    "keywords": [
      "JSON ↔ CSV",
      "json",
      "csv",
      "tsv",
      "table",
      "spreadsheet",
      "convert",
      "delimiter"
    ],
    "kind": "text",
    "path": "./convert/json-csv.ts"
  },
  {
    "id": "json-to-php",
    "name": "JSON to PHP Array Converter",
    "category": "JSON Tools",
    "description": "Convert JSON objects and arrays into PHP array syntax.",
    "keywords": [
      "JSON → PHP Array",
      "json to php array",
      "json",
      "php",
      "array",
      "convert",
      "associative"
    ],
    "kind": "text",
    "path": "./json/json-to-php.ts"
  },
  {
    "id": "json-to-insert",
    "name": "JSON to SQL INSERT Converter",
    "category": "SQL",
    "description": "Convert a JSON object or array of objects into SQL INSERT INTO statements.",
    "keywords": [
      "JSON → SQL INSERT",
      "json to sql insert",
      "sql",
      "json",
      "insert",
      "values",
      "postgresql",
      "mysql",
      "sqlite",
      "mssql"
    ],
    "kind": "text",
    "path": "./sql/json-to-insert.ts"
  },
  {
    "id": "json-xml",
    "name": "JSON to XML Converter",
    "category": "Data Conversion",
    "description": "Convert between JSON and XML with configurable attribute prefix and indentation.",
    "keywords": [
      "JSON ↔ XML",
      "json",
      "xml",
      "convert",
      "fast-xml-parser",
      "attributes"
    ],
    "kind": "text",
    "path": "./convert/json-xml.ts"
  },
  {
    "id": "json-yaml",
    "name": "JSON to YAML Converter",
    "category": "Data Conversion",
    "description": "Convert between JSON and YAML formats.",
    "keywords": [
      "JSON ↔ YAML",
      "json",
      "yaml",
      "yml",
      "convert",
      "config"
    ],
    "kind": "text",
    "path": "./convert/json-yaml.ts"
  },
  {
    "id": "json-tree-viewer",
    "name": "JSON Tree Viewer",
    "category": "JSON Tools",
    "description": "Inspect JSON interactively as a collapsible tree.",
    "keywords": [
      "json",
      "tree",
      "viewer",
      "inspect",
      "collapse",
      "expand"
    ],
    "kind": "custom",
    "path": "./formatters/json-tree.ts"
  },
  {
    "id": "jsonpath-tester",
    "name": "JSONPath Query Tester",
    "category": "JSON Tools",
    "description": "Evaluate JSONPath expressions ($, .key, [index], [*], ..key, [start:end]) against JSON.",
    "keywords": [
      "JSONPath Tester (Query JSON)",
      "jsonpath tester",
      "jsonpath",
      "json",
      "query",
      "path",
      "filter",
      "extract"
    ],
    "kind": "text",
    "path": "./json/jsonpath-tester.ts"
  },
  {
    "id": "jwt-decoder",
    "name": "JWT Decoder",
    "category": "Passwords, Tokens & Auth",
    "description": "Decode JWT header and payload JSON offline, including human-readable exp/iat/nbf timestamps.",
    "keywords": [
      "Read a JWT Token",
      "jwt decoder",
      "jwt",
      "token",
      "decode",
      "json",
      "claims",
      "exp",
      "iat",
      "nbf"
    ],
    "kind": "text",
    "path": "./encoding/jwt-decoder.ts"
  },
  {
    "id": "jwt-toolkit",
    "name": "JWT Signer & Verifier",
    "category": "Passwords, Tokens & Auth",
    "description": "Sign JWTs (HS256/HS384/HS512), verify JWT signatures with secret or JWK, and inspect JWKS key sets.",
    "keywords": [
      "JWT Sign / Verify / Inspect",
      "jwt toolkit",
      "jwt",
      "jwk",
      "jwks",
      "sign",
      "verify",
      "hs256",
      "hs384",
      "hs512",
      "jose",
      "token"
    ],
    "kind": "custom",
    "path": "./security/jwt-toolkit.ts"
  },
  {
    "id": "keycode-info",
    "name": "Key Code Finder",
    "category": "Device Tests",
    "description": "Press any key to see its key, code, keyCode, which, location and modifier flags, for keyboard shortcut and game code.",
    "keywords": [
      "Keyboard Key Code Viewer",
      "keycode info",
      "keycode",
      "key code",
      "event.key",
      "event.code",
      "keyboard event",
      "javascript key"
    ],
    "kind": "custom",
    "path": "./browser/keycode-info.ts"
  },
  {
    "id": "keyboard-tester",
    "name": "Keyboard Tester",
    "category": "Device Tests",
    "description": "Press keys on an on-screen keyboard to see which ones work, how many keys can be held at once (ghosting / rollover), and the key codes.",
    "keywords": [
      "Keyboard Tester (every key, rollover)",
      "keyboard test",
      "key tester",
      "ghosting",
      "n-key rollover",
      "stuck key",
      "broken key"
    ],
    "kind": "custom",
    "path": "./browser/keyboard-tester.ts"
  },
  {
    "id": "k8s-yaml-generator",
    "name": "Kubernetes YAML Generator",
    "category": "Config File Generators",
    "description": "Generate Kubernetes Deployment, Service, and optional Ingress manifests.",
    "keywords": [
      "Kubernetes YAML Maker",
      "kubernetes yaml generator",
      "kubernetes",
      "k8s",
      "deployment",
      "service",
      "ingress",
      "yaml",
      "manifest"
    ],
    "kind": "text",
    "path": "./devops/k8s-yaml-generator.ts"
  },
  {
    "id": "zpl-previewer",
    "name": "Label Code Editor (ZPL, EPL, TSPL)",
    "category": "Barcodes, QR & Labels",
    "description": "Write or paste Zebra ZPL, EPL2 or TSC TSPL label code and see it as it will print. Each language has its own examples, command help and reference. Convert between them only when you choose to, fill {variables} from CSV, and print.",
    "keywords": [
      "Label Code Editor & Preview (ZPL, EPL, TSPL): convert, batch, print",
      "zpl label previewer",
      "zpl",
      "epl",
      "epl2",
      "tspl",
      "tsc",
      "zebra",
      "eltron",
      "label",
      "shipping",
      "barcode",
      "printer",
      "dpmm",
      "thermal",
      "labelary",
      "convert zpl to tspl",
      "convert epl to zpl"
    ],
    "kind": "custom",
    "path": "./labels/zpl-previewer.ts"
  },
  {
    "id": "label-designer",
    "name": "Label Designer",
    "category": "Barcodes, QR & Labels",
    "description": "Design a label by dragging text, barcodes, QR and Data Matrix codes, boxes, lines, circles and images onto it, and get ZPL, EPL2 or TSPL code. Open existing label code to edit it visually, and send the result to the label previewer to fill values and print.",
    "keywords": [
      "Label Designer (drag & drop → ZPL, EPL, TSPL)",
      "label designer",
      "label maker",
      "zpl designer",
      "drag and drop",
      "zebra designer",
      "bartender",
      "shipping label",
      "barcode label",
      "epl",
      "tspl",
      "tsc"
    ],
    "kind": "custom",
    "path": "./labels/label-designer.ts"
  },
  {
    "id": "line-endings",
    "name": "Line Ending Converter (CRLF & LF)",
    "category": "Text Editing",
    "description": "Convert line endings between LF (\\n) and CRLF (\\r\\n) and inspect current endings.",
    "keywords": [
      "Line Endings (Windows CRLF ↔ Unix LF)",
      "line endings converter",
      "line endings",
      "lf",
      "crlf",
      "newline",
      "windows",
      "unix"
    ],
    "kind": "text",
    "path": "./text/line-endings.ts"
  },
  {
    "id": "line-filter",
    "name": "Line Filter",
    "category": "Text Editing",
    "description": "Keep or remove lines that contain, start with, end with or match a pattern — like grep and grep -v.",
    "keywords": [
      "Keep or Remove Lines Containing…",
      "line filter (grep)",
      "grep",
      "filter",
      "lines",
      "contains",
      "match",
      "exclude",
      "include",
      "log"
    ],
    "kind": "text",
    "path": "./text/line-filter.ts"
  },
  {
    "id": "line-numbering",
    "name": "Line Number Adder",
    "category": "Text Editing",
    "description": "Add or remove line numbers with a custom starting number and separator.",
    "keywords": [
      "Add Line Numbers",
      "line numbering",
      "line",
      "number",
      "numbering",
      "prefix",
      "remove"
    ],
    "kind": "text",
    "path": "./text/line-numbering.ts"
  },
  {
    "id": "shuffle-lines",
    "name": "Line Shuffler",
    "category": "Text Editing",
    "description": "Randomly shuffle lines using the Fisher-Yates algorithm.",
    "keywords": [
      "Shuffle Lines",
      "shuffle",
      "random",
      "randomize",
      "lines",
      "fisher-yates"
    ],
    "kind": "text",
    "path": "./text/shuffle-lines.ts"
  },
  {
    "id": "sort-lines",
    "name": "Line Sorter",
    "category": "Text Editing",
    "description": "Sort lines A→Z, naturally (file2 before file10), by number, length, IP address or date, or by one column; optionally remove duplicates.",
    "keywords": [
      "Sort Lines",
      "sort",
      "order",
      "alphabetical",
      "length",
      "numeric",
      "natural",
      "lines",
      "reverse",
      "column",
      "ip"
    ],
    "kind": "text",
    "path": "./text/sort-lines.ts"
  },
  {
    "id": "line-splitter",
    "name": "Line Splitter & Joiner",
    "category": "Text Editing",
    "description": "Split text into lines by a delimiter or join lines together with a delimiter.",
    "keywords": [
      "Split Text into Lines / Join Lines",
      "line splitter & joiner",
      "split",
      "join",
      "lines",
      "delimiter",
      "csv",
      "comma"
    ],
    "kind": "text",
    "path": "./text/line-splitter.ts"
  },
  {
    "id": "text-delimiter",
    "name": "Line Wrapper (Quotes & Commas)",
    "category": "Text Editing",
    "description": "Wrap each item with any prefix and suffix (quotes, brackets, tags) and join with any separator. Accepts lines, commas or tabs.",
    "keywords": [
      "Wrap Each Line (Quotes, Prefix, Suffix)",
      "text delimiter / wrapper",
      "wrap",
      "quote",
      "prefix",
      "suffix",
      "delimiter",
      "join",
      "sql",
      "in",
      "comma",
      "unquote",
      "csv"
    ],
    "kind": "text",
    "path": "./text/text-delimiter.ts"
  },
  {
    "id": "list-comparer",
    "name": "List Compare",
    "category": "Text Analysis & Compare",
    "description": "Find items only in A, only in B, or in both lists.",
    "keywords": [
      "Compare Two Lists",
      "list comparer",
      "list",
      "compare",
      "set",
      "intersection",
      "difference",
      "unique"
    ],
    "kind": "custom",
    "path": "./text/list-comparer.ts"
  },
  {
    "id": "list-to-code",
    "name": "List to Code Array",
    "category": "Code Generation",
    "description": "Convert a newline-separated list into a JS/TS array, Python list, JSON array, SQL IN clause, or Go slice.",
    "keywords": [
      "List → Code Array (JS, Python, Go…)",
      "list to code array",
      "list",
      "array",
      "code",
      "sql",
      "in",
      "python",
      "javascript",
      "typescript",
      "go",
      "json"
    ],
    "kind": "text",
    "path": "./generators/list-to-code.ts"
  },
  {
    "id": "loan-emi",
    "name": "Loan EMI Calculator",
    "category": "Numbers & Maths",
    "description": "Monthly instalment (EMI), total interest and a month-by-month or yearly repayment schedule.",
    "keywords": [
      "loan / emi calculator",
      "loan",
      "emi",
      "mortgage",
      "interest",
      "amortization",
      "amortisation",
      "instalment",
      "repayment"
    ],
    "kind": "text",
    "path": "./datetime/loan-emi.ts"
  },
  {
    "id": "lorem-ipsum",
    "name": "Lorem Ipsum Generator",
    "category": "Characters & Symbols",
    "description": "Generate placeholder Lorem Ipsum paragraphs, sentences, or words.",
    "keywords": [
      "Dummy Text (Lorem Ipsum)",
      "lorem ipsum generator",
      "lorem",
      "ipsum",
      "placeholder",
      "dummy",
      "text",
      "generator"
    ],
    "kind": "text",
    "path": "./text/lorem-ipsum.ts"
  },
  {
    "id": "mac-address-generator",
    "name": "MAC Address Generator",
    "category": "IP & Network",
    "description": "Generate random MAC addresses (with an optional vendor prefix, locally administered / unicast bits set correctly) or reformat MACs you paste: colons, dashes, Cisco dots, upper or lower case.",
    "keywords": [
      "MAC Address Generator & Formatter",
      "mac address generator",
      "mac",
      "random mac",
      "oui",
      "format mac",
      "cisco",
      "hardware address",
      "eui-48"
    ],
    "kind": "text",
    "path": "./network/mac-address.ts"
  },
  {
    "id": "mac-vendor",
    "name": "MAC Address Vendor Lookup",
    "category": "IP & Network",
    "description": "Find the manufacturer of a network card or device from its MAC address, using the IEEE OUI list (offline, ~38,000 vendors). Also says if the address is random/locally set (common on phones) or a multicast address. One MAC per line, any format.",
    "keywords": [
      "MAC Address Vendor Lookup (Who Made This Device?)",
      "mac vendor lookup",
      "oui lookup",
      "mac address manufacturer",
      "who made this device",
      "ieee oui",
      "mac lookup",
      "arp table vendor"
    ],
    "kind": "text",
    "path": "./network/mac-vendor.ts"
  },
  {
    "id": "markdown-preview",
    "name": "Markdown Editor & Preview",
    "category": "HTML, Markdown & Tables",
    "description": "Live side-by-side Markdown editor and HTML preview.",
    "keywords": [
      "Markdown Preview",
      "markdown",
      "md",
      "preview",
      "html",
      "render"
    ],
    "kind": "custom",
    "path": "./formatters/markdown-preview.ts"
  },
  {
    "id": "markdown-formatter",
    "name": "Markdown Formatter",
    "category": "Code Formatters",
    "description": "Tidy Markdown: consistent headings, list markers, numbering, spacing, aligned tables and wrapped code blocks, using Prettier.",
    "keywords": [
      "Markdown Pretty Print / Tidy (Prettier)",
      "markdown formatter",
      "md beautifier",
      "format markdown",
      "markdown table align",
      "prettier markdown",
      "readme formatter"
    ],
    "kind": "text",
    "path": "./formatters/markdown-formatter.ts"
  },
  {
    "id": "csv-json-to-markdown",
    "name": "Markdown Table Generator",
    "category": "HTML, Markdown & Tables",
    "description": "Convert CSV or a JSON array into a formatted Markdown table.",
    "keywords": [
      "CSV / JSON → Markdown Table",
      "csv",
      "json",
      "markdown",
      "md",
      "table",
      "github"
    ],
    "kind": "text",
    "path": "./convert/csv-json-to-markdown.ts"
  },
  {
    "id": "mermaid-editor",
    "name": "Mermaid Diagram Editor",
    "category": "Images",
    "description": "Live Mermaid diagram editor with templates, themes, and SVG export.",
    "keywords": [
      "Diagram Editor (Mermaid)",
      "mermaid diagram editor",
      "mermaid",
      "diagram",
      "flowchart",
      "sequence",
      "erd",
      "chart",
      "svg"
    ],
    "kind": "custom",
    "path": "./images/mermaid-editor.ts"
  },
  {
    "id": "meta-tag-generator",
    "name": "Meta Tag Generator",
    "category": "SEO & Website",
    "description": "Generate standard HTML <meta>, Open Graph (og:*), and Twitter Card tags.",
    "keywords": [
      "SEO & Social Share Tags Maker",
      "html meta & social tag generator",
      "seo",
      "meta",
      "open graph",
      "og",
      "twitter card",
      "html",
      "head"
    ],
    "kind": "text",
    "path": "./seo/meta-tag-generator.ts"
  },
  {
    "id": "mic-tester",
    "name": "Microphone Tester",
    "category": "Device Tests",
    "description": "Check that a microphone works: live input level, waveform, clipping warning, choose the device, and record 5 seconds to hear yourself back.",
    "keywords": [
      "Microphone Tester (level meter, waveform, playback)",
      "mic test",
      "microphone test",
      "test microphone",
      "audio input",
      "headset mic",
      "input level"
    ],
    "kind": "custom",
    "path": "./browser/mic-tester.ts"
  },
  {
    "id": "mime-finder",
    "name": "MIME Type Lookup",
    "category": "HTTP & APIs",
    "description": "Search and filter common MIME types and file extensions.",
    "keywords": [
      "File Type (MIME) ↔ Extension",
      "mime type <-> extension finder",
      "mime",
      "content-type",
      "extension",
      "file",
      "media type",
      "http"
    ],
    "kind": "text",
    "path": "./network/mime-finder.ts"
  },
  {
    "id": "mongo-to-sql",
    "name": "MongoDB Query to SQL Converter",
    "category": "SQL",
    "description": "Convert MongoDB find() filter JSON ($eq, $ne, $gt, $gte, $lt, $lte, $in, $and, $or, $regex) into a SQL WHERE clause.",
    "keywords": [
      "MongoDB Query → SQL WHERE",
      "mongodb filter to sql where",
      "sql",
      "mongodb",
      "mongo",
      "where",
      "filter",
      "query",
      "convert"
    ],
    "kind": "text",
    "path": "./sql/mongo-to-sql.ts"
  },
  {
    "id": "morse-code",
    "name": "Morse Code Translator",
    "category": "Encoding & Decoding",
    "description": "Translate text to Morse code (letters split by spaces, words by /) and back.",
    "keywords": [
      "morse code encode / decode",
      "morse",
      "dot",
      "dash",
      "telegraph",
      "sos",
      "cw"
    ],
    "kind": "text",
    "path": "./encoding/morse-code.ts"
  },
  {
    "id": "mouse-tester",
    "name": "Mouse Tester",
    "category": "Device Tests",
    "description": "Test every mouse button including back/forward, spot a switch that double-clicks by itself, the scroll wheel and tilt, and movement rate.",
    "keywords": [
      "Mouse Tester (buttons, double-click, wheel)",
      "mouse test",
      "click test",
      "double click test",
      "scroll wheel test",
      "mouse button test"
    ],
    "kind": "custom",
    "path": "./browser/mouse-tester.ts"
  },
  {
    "id": "mysql-to-html",
    "name": "MySQL Output to HTML Table",
    "category": "HTML, Markdown & Tables",
    "description": "Convert MySQL CLI ASCII table output (+---+ / | col |) into an HTML <table>.",
    "keywords": [
      "MySQL Console Table → HTML Table",
      "mysql ascii → html table",
      "mysql",
      "sql",
      "ascii",
      "cli",
      "table",
      "html"
    ],
    "kind": "text",
    "path": "./convert/mysql-to-html.ts"
  },
  {
    "id": "nato-phonetic",
    "name": "NATO Phonetic Alphabet Speller",
    "category": "Encoding & Decoding",
    "description": "Spell out codes, IDs and passwords as Alfa Bravo Charlie… for reading over the phone.",
    "keywords": [
      "Spell It Out (NATO Alfa, Bravo…)",
      "nato phonetic alphabet",
      "nato",
      "phonetic",
      "alphabet",
      "spell",
      "alfa",
      "bravo",
      "radio"
    ],
    "kind": "text",
    "path": "./encoding/nato-phonetic.ts"
  },
  {
    "id": "boilerplate-nextjs",
    "name": "Next.js (App Router) Boilerplate",
    "category": "Tech Stack Boilerplates",
    "description": "Multi-file Next.js App Router + TypeScript + API route starter project with ZIP download.",
    "keywords": [
      "boilerplate",
      "starter",
      "template",
      "nextjs",
      "next",
      "react",
      "app router",
      "scaffold"
    ],
    "kind": "custom",
    "path": "./boilerplates/nextjs.ts"
  },
  {
    "id": "nginx-config-generator",
    "name": "Nginx Config Generator",
    "category": "Config File Generators",
    "description": "Generate Nginx server blocks for reverse proxies, static SPAs, and HTTPS/SSL termination.",
    "keywords": [
      "Nginx Config Maker",
      "nginx config generator",
      "nginx",
      "reverse proxy",
      "spa",
      "ssl",
      "https",
      "server block"
    ],
    "kind": "text",
    "path": "./devops/nginx-config-generator.ts"
  },
  {
    "id": "boilerplate-node-api",
    "name": "Node.js + Express + TS API Boilerplate",
    "category": "Tech Stack Boilerplates",
    "description": "Multi-file Node.js + Express + TypeScript REST API starter with Vitest and Dockerfile.",
    "keywords": [
      "boilerplate",
      "starter",
      "template",
      "node",
      "express",
      "typescript",
      "api",
      "backend"
    ],
    "kind": "custom",
    "path": "./boilerplates/node-api.ts"
  },
  {
    "id": "number-base",
    "name": "Number Base Converter",
    "category": "Numbers & Maths",
    "description": "Convert integers between Binary (2), Octal (8), Decimal (10), and Hexadecimal (16), including arbitrary-precision BigInt.",
    "keywords": [
      "Number Base Converter (Binary, Hex, Octal)",
      "number base converter",
      "number",
      "base",
      "radix",
      "binary",
      "octal",
      "decimal",
      "hex",
      "hexadecimal",
      "bigint"
    ],
    "kind": "text",
    "path": "./datetime/number-base.ts"
  },
  {
    "id": "number-formatter",
    "name": "Number Formatter by Country",
    "category": "Numbers & Maths",
    "description": "Show a number with thousands separators for different countries (1,234,567 / 12,34,567 / 1.234.567), compact, scientific and as currency.",
    "keywords": [
      "Number Formatting by Country (1,234,567)",
      "number formatter",
      "number",
      "format",
      "thousands",
      "separator",
      "comma",
      "lakh",
      "currency",
      "locale",
      "compact"
    ],
    "kind": "text",
    "path": "./datetime/number-formatter.ts"
  },
  {
    "id": "number-to-words",
    "name": "Number to Words Converter",
    "category": "Numbers & Maths",
    "description": "Write numbers out in English words, in international (million/billion) or Indian (lakh/crore) style, e.g. for cheques and invoices.",
    "keywords": [
      "Number to Words (Cheque Amount)",
      "number to words",
      "number",
      "words",
      "spell",
      "cheque",
      "check",
      "amount",
      "lakh",
      "crore",
      "million"
    ],
    "kind": "text",
    "path": "./datetime/number-to-words.ts"
  },
  {
    "id": "numeronym-generator",
    "name": "Numeronym Generator (i18n, k8s)",
    "category": "Text Editing",
    "description": "Shorten words to numeronyms: first letter, number of letters in between, last letter (internationalization → i18n). One word or phrase per line.",
    "keywords": [
      "Numeronym Maker (i18n, k8s, a11y)",
      "numeronym generator",
      "i18n",
      "k8s",
      "a11y",
      "l10n",
      "abbreviation"
    ],
    "kind": "text",
    "path": "./text/numeronym.ts"
  },
  {
    "id": "password-generator",
    "name": "Password Generator",
    "category": "Passwords, Tokens & Auth",
    "description": "Generate cryptographically random passwords with configurable character sets and entropy.",
    "keywords": [
      "password",
      "passphrase",
      "random",
      "crypto",
      "security",
      "entropy"
    ],
    "kind": "text",
    "path": "./generators/password-generator.ts"
  },
  {
    "id": "password-strength",
    "name": "Password Strength Checker",
    "category": "Passwords, Tokens & Auth",
    "description": "Analyse password entropy, character classes, common patterns, and estimated crack time offline.",
    "keywords": [
      "How Strong Is My Password?",
      "password strength analyser",
      "password",
      "strength",
      "entropy",
      "security",
      "crack",
      "audit"
    ],
    "kind": "text",
    "path": "./generators/password-strength.ts"
  },
  {
    "id": "pdf-signature",
    "name": "PDF Signature Checker",
    "category": "Encryption & Keys",
    "description": "Open a signed PDF to see every signature: who signed, when and why, whether the document was changed after signing, whether the signature matches the certificate, and the certificate chain. Runs on this computer.",
    "keywords": [
      "PDF Digital Signature Checker",
      "pdf signature",
      "verify signed pdf",
      "digital signature",
      "pkcs7",
      "cms",
      "pades",
      "esign",
      "dsc"
    ],
    "kind": "custom",
    "path": "./security/pdf-signature.ts"
  },
  {
    "id": "pem-jwk",
    "name": "PEM to JWK Key Converter",
    "category": "Encryption & Keys",
    "description": "Convert asymmetric keys between PEM (SPKI / PKCS#8) and JSON Web Key (JWK) format.",
    "keywords": [
      "Key Format Converter (PEM ↔ JWK)",
      "pem <-> jwk converter",
      "pem",
      "jwk",
      "spki",
      "pkcs8",
      "jose",
      "rsa",
      "ecdsa",
      "ed25519",
      "convert"
    ],
    "kind": "text",
    "path": "./security/pem-jwk.ts"
  },
  {
    "id": "percentage-calculator",
    "name": "Percentage Calculator",
    "category": "Numbers & Maths",
    "description": "X% of Y, X is what % of Y, % change from X to Y, and adding/removing a percentage (tax, discount, margin).",
    "keywords": [
      "percent",
      "percentage",
      "change",
      "increase",
      "decrease",
      "discount",
      "tax",
      "gst",
      "vat",
      "margin"
    ],
    "kind": "text",
    "path": "./datetime/percentage-calculator.ts"
  },
  {
    "id": "pgp-tool",
    "name": "PGP Encryption & Signing",
    "category": "Encryption & Keys",
    "description": "OpenPGP in the browser: make a key pair (Curve25519 or RSA 4096), encrypt for recipients, decrypt, clear-sign, verify signatures and inspect a key’s fingerprint. Compatible with GnuPG.",
    "keywords": [
      "PGP / GPG Encrypt, Decrypt, Sign & Make Keys",
      "pgp",
      "gpg",
      "gnupg",
      "openpgp",
      "pgp encrypt",
      "pgp decrypt",
      "pgp key generator",
      "clearsign",
      "verify signature",
      "fingerprint"
    ],
    "kind": "custom",
    "path": "./security/pgp-tool.ts"
  },
  {
    "id": "phone-parser",
    "name": "Phone Number Validator & Formatter",
    "category": "Text Analysis & Compare",
    "description": "Check phone numbers for any country and write them in every format: international (+91 98765 43210), national, E.164 (+919876543210) and tel: links. Tells you the country and whether it is a mobile, landline or toll-free number. One number per line, or paste text to find numbers in it.",
    "keywords": [
      "Phone Number Parser, Validator & Formatter",
      "phone number validator",
      "phone parser",
      "e.164",
      "format phone number",
      "mobile number check",
      "international format",
      "country code",
      "libphonenumber",
      "tel link"
    ],
    "kind": "text",
    "path": "./text/phone-parser.ts"
  },
  {
    "id": "php-formatter",
    "name": "PHP Formatter",
    "category": "Code Formatters",
    "description": "Format PHP code (classes, functions, arrays, mixed HTML/PHP) with Prettier’s PHP plugin, close to PSR-12 style.",
    "keywords": [
      "PHP Pretty Print (Prettier)",
      "php formatter",
      "php beautifier",
      "format php",
      "psr-12",
      "prettier php"
    ],
    "kind": "text",
    "path": "./formatters/php-formatter.ts"
  },
  {
    "id": "php-parser",
    "name": "PHP print_r & var_dump to JSON",
    "category": "Data Conversion",
    "description": "Parse PHP print_r() or var_dump() output into formatted JSON.",
    "keywords": [
      "PHP print_r / var_dump → JSON",
      "php",
      "print_r",
      "var_dump",
      "json",
      "array",
      "object",
      "parse"
    ],
    "kind": "text",
    "path": "./convert/php-parser.ts"
  },
  {
    "id": "placeholder-image",
    "name": "Placeholder Image Generator",
    "category": "Images",
    "description": "Make an offline placeholder image (e.g. 1200×630) as SVG, a data URI, an <img> tag or CSS background — no external placeholder service needed.",
    "keywords": [
      "Placeholder Image Maker",
      "placeholder image generator",
      "placeholder",
      "image",
      "dummy",
      "svg",
      "mock",
      "data uri",
      "wireframe"
    ],
    "kind": "text",
    "path": "./images/placeholder-image.ts"
  },
  {
    "id": "port-reference",
    "name": "Port Number Lookup",
    "category": "IP & Network",
    "description": "Search and filter common TCP/UDP network ports and services.",
    "keywords": [
      "Common Port Numbers",
      "well-known port reference",
      "port",
      "tcp",
      "udp",
      "ssh",
      "http",
      "https",
      "dns",
      "postgres",
      "redis",
      "network"
    ],
    "kind": "text",
    "path": "./network/port-reference.ts"
  },
  {
    "id": "punycode",
    "name": "Punycode Converter",
    "category": "Encoding & Decoding",
    "description": "Convert international domain names (münchen.de, 例え.jp) to their xn-- ASCII form and back. One per line.",
    "keywords": [
      "International Domain Names (Punycode)",
      "punycode / idn converter",
      "punycode",
      "idn",
      "domain",
      "xn--",
      "unicode",
      "international",
      "dns"
    ],
    "kind": "text",
    "path": "./encoding/punycode.ts"
  },
  {
    "id": "boilerplate-python-cli",
    "name": "Python CLI / Package Boilerplate",
    "category": "Tech Stack Boilerplates",
    "description": "Multi-file Python pyproject.toml CLI package starter with argparse and pytest.",
    "keywords": [
      "boilerplate",
      "starter",
      "template",
      "python",
      "cli",
      "pyproject",
      "package"
    ],
    "kind": "custom",
    "path": "./boilerplates/python-cli.ts"
  },
  {
    "id": "boilerplate-python-fastapi",
    "name": "Python FastAPI Boilerplate",
    "category": "Tech Stack Boilerplates",
    "description": "Multi-file Python FastAPI + Pydantic + Pytest + Dockerfile starter project with ZIP download.",
    "keywords": [
      "boilerplate",
      "starter",
      "template",
      "python",
      "fastapi",
      "uvicorn",
      "pytest",
      "api"
    ],
    "kind": "custom",
    "path": "./boilerplates/python-fastapi.ts"
  },
  {
    "id": "python-formatter",
    "name": "Python Formatter",
    "category": "Code Formatters",
    "description": "Format Python code the way Black does, using the Ruff formatter compiled to WebAssembly: spacing, quotes, line wrapping, trailing commas. Runs offline.",
    "keywords": [
      "Python Pretty Print (Ruff / Black style)",
      "python formatter",
      "python beautifier",
      "black formatter",
      "ruff format",
      "format python",
      "pep 8"
    ],
    "kind": "text",
    "path": "./formatters/python-formatter.ts"
  },
  {
    "id": "barcode-scanner",
    "name": "QR & Barcode Scanner",
    "category": "Barcodes, QR & Labels",
    "description": "Read QR codes and barcodes (Data Matrix, PDF417, Aztec, Code 128, EAN/UPC…) from an image, a pasted screenshot or the camera. Works offline.",
    "keywords": [
      "QR & Barcode Scanner (image, paste or camera)",
      "qr reader",
      "qr scanner",
      "barcode reader",
      "decode qr",
      "scan barcode",
      "data matrix"
    ],
    "kind": "custom",
    "path": "./images/barcode-scanner.ts"
  },
  {
    "id": "qr-generator",
    "name": "QR Code Generator",
    "category": "Barcodes, QR & Labels",
    "description": "Generate and download QR codes as PNG offline.",
    "keywords": [
      "QR Code Maker",
      "qr code generator",
      "qr",
      "qrcode",
      "barcode",
      "png",
      "url"
    ],
    "kind": "custom",
    "path": "./generators/qr-generator.ts"
  },
  {
    "id": "query-string-parser",
    "name": "Query String to JSON Converter",
    "category": "Data Conversion",
    "description": "Convert between URL query strings and JSON objects.",
    "keywords": [
      "URL Query String ↔ JSON",
      "query string ↔ json",
      "query",
      "querystring",
      "url",
      "searchparams",
      "json",
      "params"
    ],
    "kind": "text",
    "path": "./convert/query-string-parser.ts"
  },
  {
    "id": "quoted-printable",
    "name": "Quoted-Printable Encoder & Decoder",
    "category": "Encoding & Decoding",
    "description": "Encode or decode e-mail Quoted-Printable text (=C3=A9 style), as found in .eml files and MIME parts.",
    "keywords": [
      "Email Quoted-Printable Encode / Decode",
      "quoted-printable encode / decode",
      "quoted-printable",
      "qp",
      "email",
      "mime",
      "eml",
      "=3D",
      "decode"
    ],
    "kind": "text",
    "path": "./encoding/quoted-printable.ts"
  },
  {
    "id": "random-colour",
    "name": "Random Colour Generator",
    "category": "CSS & Colour",
    "description": "Random colours that go together: choose how many, how they relate (neighbours, opposites, one hue…) and the tone (vibrant, pastel, muted, dark). Press Space for a new set; click any value to copy HEX, RGB, HSL, HSV or CMYK.",
    "keywords": [
      "Random Colour Picker",
      "random harmonious colour generator",
      "random",
      "colour",
      "color",
      "harmony",
      "hex",
      "rgb",
      "hsl",
      "palette",
      "pastel",
      "random color"
    ],
    "kind": "custom",
    "path": "./css/random-colour.ts"
  },
  {
    "id": "randomiser",
    "name": "Random Picker & Shuffler",
    "category": "Generators & IDs",
    "description": "Shuffle lines, pick random items from a list, or generate random integers in a range.",
    "keywords": [
      "Pick Random Items / Shuffle / Random Numbers",
      "randomiser",
      "random",
      "shuffle",
      "pick",
      "sample",
      "numbers",
      "dice",
      "lottery"
    ],
    "kind": "text",
    "path": "./generators/randomiser.ts"
  },
  {
    "id": "random-port-generator",
    "name": "Random Port Generator",
    "category": "IP & Network",
    "description": "Pick random port numbers for a new service, skipping well-known ports (0–1023) and ports popular apps already use (3000, 5432, 8080…).",
    "keywords": [
      "Random Port Number Generator",
      "random port generator",
      "port",
      "free port",
      "dev server",
      "ephemeral"
    ],
    "kind": "text",
    "path": "./network/random-port.ts"
  },
  {
    "id": "random-string",
    "name": "Random String Generator",
    "category": "Generators & IDs",
    "description": "Generate cryptographically random alphanumeric, hex, or custom-charset strings.",
    "keywords": [
      "Random Text / Token Generator",
      "random string generator",
      "random",
      "string",
      "token",
      "hex",
      "alphanumeric",
      "charset"
    ],
    "kind": "text",
    "path": "./generators/random-string.ts"
  },
  {
    "id": "boilerplate-react-vite",
    "name": "React + Vite + TS Boilerplate",
    "category": "Tech Stack Boilerplates",
    "description": "Multi-file React 19 + Vite + TypeScript + Vitest starter project with ZIP download.",
    "keywords": [
      "boilerplate",
      "starter",
      "template",
      "react",
      "vite",
      "typescript",
      "spa",
      "scaffold"
    ],
    "kind": "custom",
    "path": "./boilerplates/react-vite.ts"
  },
  {
    "id": "regex-railroad",
    "name": "Regex Diagram Viewer",
    "category": "Regex",
    "description": "Visualize regular expressions as interactive SVG railroad diagrams (sequences, alternations, quantifiers, groups, and character classes).",
    "keywords": [
      "Regex as a Diagram",
      "regex railroad diagram",
      "regex",
      "regexp",
      "railroad",
      "diagram",
      "svg",
      "visualize",
      "ast",
      "parser"
    ],
    "kind": "custom",
    "path": "./regex/regex-railroad.ts"
  },
  {
    "id": "regex-escape",
    "name": "Regex Escaper",
    "category": "Regex",
    "description": "Escape special characters so text can be matched literally in a regular expression; can also build a pattern from a list (a|b|c).",
    "keywords": [
      "Escape Text for Regex",
      "regex escape",
      "regex",
      "escape",
      "literal",
      "quote",
      "special characters",
      "alternation",
      "pattern"
    ],
    "kind": "text",
    "path": "./regex/regex-escape.ts"
  },
  {
    "id": "regex-explainer",
    "name": "Regex Explainer",
    "category": "Regex",
    "description": "Explain a regular expression token by token in plain English, including anchors, classes, quantifiers, groups, lookarounds, and flags.",
    "keywords": [
      "Explain a Regex in Words",
      "regex explainer",
      "regex",
      "regexp",
      "explain",
      "pattern",
      "tokens",
      "lookahead",
      "quantifier",
      "flags"
    ],
    "kind": "text",
    "path": "./regex/regex-explainer.ts"
  },
  {
    "id": "regex-replace-generator",
    "name": "Regex Find & Replace Generator",
    "category": "Regex",
    "description": "Generate Find & Replace regular expressions from Input → Expected Output examples, ready for Notepad++, VS Code, JavaScript, and Python.",
    "keywords": [
      "regex",
      "find and replace",
      "notepad++",
      "npp",
      "capture group",
      "transform",
      "examples",
      "replace",
      "pcre"
    ],
    "kind": "custom",
    "path": "./regex/regex-replace-generator.ts"
  },
  {
    "id": "regex-generator",
    "name": "Regex Generator",
    "category": "Regex",
    "description": "Create a regular expression without writing one: give example values (and ones that must not match) and pick a suggested pattern, or build it step by step from plain-English parts. Explains the result, tests it, and gives code for JavaScript, Python, Java, C#, PHP and Go.",
    "keywords": [
      "Make a regex from examples",
      "regex builder",
      "regex generator",
      "regular expression",
      "regexp",
      "generate",
      "create",
      "build",
      "from examples",
      "pattern",
      "visual"
    ],
    "kind": "custom",
    "path": "./regex/regex-generator.ts"
  },
  {
    "id": "regex-library",
    "name": "Regex Pattern Library",
    "category": "Regex",
    "description": "Searchable library of common verified regular expression patterns (Email, URL, IPv4, IPv6, UUID, ISO Date, SemVer, JWT, Slug, Hex Colour).",
    "keywords": [
      "Ready-Made Regex Patterns",
      "ISO 8601 Date (YYYY-MM-DD)",
      "regex pattern library",
      "regex",
      "library",
      "patterns",
      "email",
      "url",
      "ipv4",
      "ipv6",
      "uuid",
      "semver",
      "jwt",
      "slug"
    ],
    "kind": "text",
    "path": "./regex/regex-library.ts"
  },
  {
    "id": "regex-tester",
    "name": "Regex Tester",
    "category": "Regex",
    "description": "Test regular expressions with match groups and live replace.",
    "keywords": [
      "Regex Tester (Match & Replace)",
      "regex tester",
      "regex",
      "regexp",
      "match",
      "replace",
      "groups",
      "test"
    ],
    "kind": "custom",
    "path": "./regex/regex-tester.ts"
  },
  {
    "id": "duplicate-line-counts",
    "name": "Repeated Line Counter",
    "category": "Text Analysis & Compare",
    "description": "Find duplicate lines and display their occurrence counts sorted by frequency.",
    "keywords": [
      "Count Repeated Lines",
      "duplicate line counts",
      "duplicate",
      "count",
      "frequency",
      "occurrences",
      "lines"
    ],
    "kind": "text",
    "path": "./text/duplicate-line-counts.ts"
  },
  {
    "id": "html-wysiwyg",
    "name": "Rich Text to HTML Editor",
    "category": "HTML, Markdown & Tables",
    "description": "Write formatted text with a toolbar (headings, bold, lists, links, tables) and get clean HTML, or paste HTML to edit it visually.",
    "keywords": [
      "Rich Text → HTML Editor (WYSIWYG)",
      "html wysiwyg editor",
      "wysiwyg",
      "rich text",
      "html editor",
      "contenteditable",
      "email html"
    ],
    "kind": "custom",
    "path": "./browser/html-wysiwyg.ts"
  },
  {
    "id": "robots-txt-generator",
    "name": "robots.txt Generator",
    "category": "SEO & Website",
    "description": "Generate a standard robots.txt file for search engine crawlers.",
    "keywords": [
      "robots.txt Maker",
      "robots.txt generator",
      "seo",
      "robots",
      "robots.txt",
      "crawler",
      "sitemap",
      "disallow",
      "allow"
    ],
    "kind": "text",
    "path": "./seo/robots-txt-generator.ts"
  },
  {
    "id": "roman-numerals",
    "name": "Roman Numeral Converter",
    "category": "Numbers & Maths",
    "description": "Convert numbers 1–3999 to Roman numerals and back. One value per line; direction is detected.",
    "keywords": [
      "Roman Numerals ↔ Numbers",
      "roman",
      "numeral",
      "mcmxcix",
      "number",
      "convert"
    ],
    "kind": "text",
    "path": "./datetime/roman-numerals.ts"
  },
  {
    "id": "rot13",
    "name": "ROT13 & Caesar Cipher",
    "category": "Encoding & Decoding",
    "description": "Apply ROT13 or a custom Caesar cipher shift to ASCII letters.",
    "keywords": [
      "ROT13 / Caesar Shift Cipher",
      "rot13 / caesar cipher",
      "rot13",
      "caesar",
      "cipher",
      "shift",
      "rotate"
    ],
    "kind": "text",
    "path": "./encoding/rot13.ts"
  },
  {
    "id": "keypair-generator",
    "name": "RSA & EC Key Pair Generator",
    "category": "Encryption & Keys",
    "description": "Generate RSA-2048/4096 or ECDSA P-256/P-384 asymmetric key pairs in SPKI/PKCS#8 PEM format using WebCrypto.",
    "keywords": [
      "Public / Private Key Generator (RSA, EC)",
      "key pair generator (pem)",
      "keypair",
      "rsa",
      "ecdsa",
      "p256",
      "p384",
      "pem",
      "spki",
      "pkcs8",
      "generate"
    ],
    "kind": "text",
    "path": "./security/keypair-generator.ts"
  },
  {
    "id": "rsa-tool",
    "name": "RSA Encryption & Signing",
    "category": "Encryption & Keys",
    "description": "Encrypt with an RSA public key (OAEP or PKCS#1 v1.5), decrypt with the private key, sign and verify (SHA-256), get the public key from a private key, or make a new key pair. PKCS#1, PKCS#8, encrypted keys and certificates are accepted.",
    "keywords": [
      "RSA Encrypt / Decrypt / Sign & Private → Public Key",
      "rsa encrypt",
      "rsa decrypt",
      "rsa oaep",
      "pkcs1",
      "public key from private key",
      "rsa sign",
      "rsa verify",
      "pem",
      "openssl rsautl"
    ],
    "kind": "custom",
    "path": "./security/rsa-tool.ts"
  },
  {
    "id": "boilerplate-rust",
    "name": "Rust Cargo Boilerplate",
    "category": "Tech Stack Boilerplates",
    "description": "Multi-file Rust Cargo starter with Cargo.toml, src/main.rs, unit tests, and Dockerfile.",
    "keywords": [
      "boilerplate",
      "starter",
      "template",
      "rust",
      "cargo",
      "cli"
    ],
    "kind": "custom",
    "path": "./boilerplates/rust.ts"
  },
  {
    "id": "safelink-decoder",
    "name": "Safe Link Decoder",
    "category": "HTTP & APIs",
    "description": "Get the real address behind Outlook Safe Links, Google /url redirects, Facebook l.php and Proofpoint URL Defense links. One link per line.",
    "keywords": [
      "Outlook Safe Link / Redirect Link Decoder",
      "outlook safelink decoder",
      "safelinks",
      "safe links",
      "microsoft defender",
      "redirect",
      "unwrap url",
      "proofpoint",
      "urldefense"
    ],
    "kind": "text",
    "path": "./network/safelink-decoder.ts"
  },
  {
    "id": "scss-less-formatter",
    "name": "SCSS & LESS Formatter",
    "category": "Code Formatters",
    "description": "Format SCSS and LESS stylesheets (nesting, variables, mixins, @use/@include) with Prettier.",
    "keywords": [
      "SCSS / Sass / LESS Pretty Print (Prettier)",
      "scss formatter",
      "sass beautifier",
      "less formatter",
      "format scss",
      "prettier css",
      "stylesheet formatter"
    ],
    "kind": "text",
    "path": "./formatters/scss-less-formatter.ts"
  },
  {
    "id": "string-obfuscator",
    "name": "Secret Masker",
    "category": "Passwords, Tokens & Auth",
    "description": "Hide most of a token, key, card or email so it can be shared safely: sk-abc…xyz → sk-a**********xyz. One value per line.",
    "keywords": [
      "Mask Secrets (Show Only First/Last Characters)",
      "string obfuscator",
      "mask",
      "redact",
      "hide",
      "secret",
      "api key",
      "token",
      "pii"
    ],
    "kind": "text",
    "path": "./text/string-obfuscator.ts"
  },
  {
    "id": "semver-checker",
    "name": "Semantic Version Checker",
    "category": "Shell, Git & Scheduling",
    "description": "Validate Semantic Versioning strings, test version ranges, bump versions, and compare two versions.",
    "keywords": [
      "Version Number Checker (SemVer)",
      "semver checker & bumper",
      "semver",
      "version",
      "satisfies",
      "range",
      "npm",
      "bump",
      "compare"
    ],
    "kind": "text",
    "path": "./devops/semver-checker.ts"
  },
  {
    "id": "sha3-keccak",
    "name": "SHA-3 & Keccak Hash Generator",
    "category": "Hashes",
    "description": "Compute NIST SHA3-256, SHA3-512, and Ethereum-style Keccak-256 digests.",
    "keywords": [
      "SHA-3 / Keccak Hash",
      "sha-3 & keccak hash",
      "sha3",
      "keccak",
      "sha3-256",
      "sha3-512",
      "keccak-256",
      "ethereum"
    ],
    "kind": "text",
    "path": "./hashes/sha3-keccak.ts"
  },
  {
    "id": "pluralise",
    "name": "Singular & Plural Converter",
    "category": "Text Editing",
    "description": "Turn English words (e.g. table or model names) into plurals or singulars, one per line.",
    "keywords": [
      "Singular ↔ Plural Words",
      "pluralise / singularise",
      "plural",
      "singular",
      "pluralize",
      "singularize",
      "inflect",
      "table name",
      "english"
    ],
    "kind": "text",
    "path": "./text/pluralise.ts"
  },
  {
    "id": "sitemap-generator",
    "name": "Sitemap Generator",
    "category": "SEO & Website",
    "description": "Convert a list of URLs into a valid sitemap.xml document.",
    "keywords": [
      "Sitemap.xml Maker",
      "xml sitemap generator",
      "seo",
      "sitemap",
      "sitemap.xml",
      "xml",
      "urls",
      "crawler"
    ],
    "kind": "text",
    "path": "./seo/sitemap-generator.ts"
  },
  {
    "id": "sm-crypto",
    "name": "SM2, SM3 & SM4 Ciphers",
    "category": "Encryption & Keys",
    "description": "China’s national standard algorithms: SM3 hash, SM4 block cipher (ECB/CBC, 128-bit key) and SM2 public-key encryption and signatures (make a key pair, encrypt, decrypt, sign, verify). Keys and output in hex.",
    "keywords": [
      "SM2 / SM3 / SM4 (Chinese National Ciphers)",
      "sm2",
      "sm3",
      "sm4",
      "guomi",
      "国密",
      "chinese cipher",
      "sm2 encrypt",
      "sm4 decrypt",
      "sm3 hash",
      "gm/t"
    ],
    "kind": "text",
    "path": "./security/sm-crypto.ts"
  },
  {
    "id": "speaker-tester",
    "name": "Speaker & Headphone Tester",
    "category": "Device Tests",
    "description": "Play sound on the left, right or both channels to check stereo, a 20 Hz–20 kHz sweep, a tone of any pitch and white noise.",
    "keywords": [
      "Speaker & Headphone Tester (left / right)",
      "speaker test",
      "left right audio test",
      "stereo test",
      "headphone test",
      "sound test",
      "frequency sweep"
    ],
    "kind": "custom",
    "path": "./browser/speaker-tester.ts"
  },
  {
    "id": "sql-ddl-builder",
    "name": "SQL CREATE & ALTER TABLE Builder",
    "category": "SQL",
    "description": "Generate CREATE TABLE or ALTER TABLE statements from a list of columns (name:type:nullable per line).",
    "keywords": [
      "SQL Table Builder (CREATE / ALTER)",
      "sql ddl builder",
      "sql",
      "ddl",
      "create table",
      "alter table",
      "schema",
      "column"
    ],
    "kind": "text",
    "path": "./sql/sql-ddl-builder.ts"
  },
  {
    "id": "sql-type-mapper",
    "name": "SQL Data Type Mapper",
    "category": "SQL",
    "description": "Map SQL data types across PostgreSQL, MySQL, SQLite, and SQL Server.",
    "keywords": [
      "SQL Data Types Between Databases",
      "sql data type mapper",
      "sql",
      "types",
      "mapper",
      "postgresql",
      "mysql",
      "sqlite",
      "mssql",
      "ddl"
    ],
    "kind": "text",
    "path": "./sql/sql-type-mapper.ts"
  },
  {
    "id": "sql-formatter",
    "name": "SQL Formatter & Minifier",
    "category": "Code Formatters",
    "description": "Format or minify SQL queries across multiple SQL dialects.",
    "keywords": [
      "SQL Pretty Print / Beautify & Minify",
      "sql formatter",
      "sql",
      "pretty",
      "beautify",
      "format",
      "minify",
      "postgresql",
      "mysql",
      "sqlite",
      "tsql",
      "query"
    ],
    "kind": "text",
    "path": "./formatters/sql-formatter.ts"
  },
  {
    "id": "sql-in-clause",
    "name": "SQL IN List Generator",
    "category": "SQL",
    "description": "Turn any list (one per line, comma-separated, already quoted…) into 'a','b' / \"a\",\"b\" / a,b / IN (...) / ANY(ARRAY[...]) / VALUES and more.",
    "keywords": [
      "List → SQL IN / 'a','b' / \"a\",\"b\"",
      "sql in clause & list formatter",
      "sql",
      "in",
      "not in",
      "list",
      "values",
      "quote",
      "quotes",
      "comma",
      "comma separated",
      "csv",
      "filter",
      "where",
      "single quote",
      "double quote",
      "unquote",
      "delimiter",
      "oracle",
      "any",
      "array"
    ],
    "kind": "text",
    "path": "./sql/sql-in-clause.ts"
  },
  {
    "id": "sql-to-json",
    "name": "SQL INSERT to JSON Converter",
    "category": "SQL",
    "description": "Parse SQL INSERT INTO ... VALUES statements into a JSON array.",
    "keywords": [
      "SQL INSERT → JSON",
      "sql insert to json",
      "sql",
      "json",
      "insert",
      "parse",
      "convert",
      "values"
    ],
    "kind": "text",
    "path": "./sql/sql-to-json.ts"
  },
  {
    "id": "sql-to-php",
    "name": "SQL INSERT to PHP Array Converter",
    "category": "SQL",
    "description": "Convert SQL INSERT INTO ... VALUES statements into PHP associative arrays.",
    "keywords": [
      "SQL INSERT → PHP Array",
      "sql insert to php array",
      "sql",
      "php",
      "array",
      "insert",
      "associative",
      "convert"
    ],
    "kind": "text",
    "path": "./sql/sql-to-php.ts"
  },
  {
    "id": "sql-pagination",
    "name": "SQL Pagination Helper",
    "category": "SQL",
    "description": "Add paging to a SELECT for PostgreSQL, MySQL, SQLite, SQL Server or Oracle: LIMIT/OFFSET, OFFSET…FETCH, ROW_NUMBER() or fast keyset paging.",
    "keywords": [
      "Add Paging to a SQL Query",
      "sql pagination generator",
      "sql",
      "pagination",
      "paging",
      "limit",
      "offset",
      "fetch",
      "row_number",
      "keyset",
      "seek",
      "top"
    ],
    "kind": "text",
    "path": "./sql/sql-pagination.ts"
  },
  {
    "id": "sql-templates",
    "name": "SQL Procedure & Permission Templates",
    "category": "SQL",
    "description": "Generate SQL Stored Procedure or GRANT / REVOKE permission templates for PostgreSQL, MySQL, and SQL Server.",
    "keywords": [
      "SQL Templates (Procedures, Permissions)",
      "sql stored procedure & dcl templates",
      "sql",
      "template",
      "stored procedure",
      "grant",
      "revoke",
      "dcl",
      "permissions"
    ],
    "kind": "text",
    "path": "./sql/sql-templates.ts"
  },
  {
    "id": "sql-query-builder",
    "name": "SQL SELECT Builder",
    "category": "SQL",
    "description": "Build SELECT queries with WHERE, JOIN, ORDER BY, and LIMIT/OFFSET pagination from options or a JSON spec.",
    "keywords": [
      "sql query builder",
      "sql",
      "select",
      "query",
      "builder",
      "where",
      "join",
      "pagination",
      "limit",
      "offset"
    ],
    "kind": "text",
    "path": "./sql/sql-query-builder.ts"
  },
  {
    "id": "sql-escape-case",
    "name": "SQL String Escaper & Name Case",
    "category": "SQL",
    "description": "Escape or unescape SQL string literals, or convert SQL identifiers between snake_case and camelCase.",
    "keywords": [
      "Escape SQL Text & Change Name Case",
      "sql escape & identifier case",
      "sql",
      "escape",
      "unescape",
      "quote",
      "snake_case",
      "camelCase",
      "case"
    ],
    "kind": "text",
    "path": "./sql/sql-escape-case.ts"
  },
  {
    "id": "sql-schema-to-json",
    "name": "SQL Table to JSON Schema",
    "category": "Code Generation",
    "description": "Parse CREATE TABLE SQL DDL statements into JSON Schema or sample JSON objects.",
    "keywords": [
      "SQL CREATE TABLE → JSON Schema",
      "sql ddl to json schema",
      "sql",
      "ddl",
      "create table",
      "json schema",
      "sample json",
      "database",
      "codegen"
    ],
    "kind": "text",
    "path": "./codegen/sql-schema-to-json.ts"
  },
  {
    "id": "sql-dml-builder",
    "name": "SQL UPDATE, DELETE & UPSERT Builder",
    "category": "SQL",
    "description": "Generate UPDATE, DELETE, or UPSERT (ON CONFLICT / ON DUPLICATE KEY) statements from a JSON object.",
    "keywords": [
      "SQL UPDATE / DELETE / UPSERT Builder",
      "sql dml builder (update / delete / upsert)",
      "sql",
      "dml",
      "update",
      "delete",
      "upsert",
      "on conflict",
      "on duplicate key"
    ],
    "kind": "text",
    "path": "./sql/sql-dml-builder.ts"
  },
  {
    "id": "ssh-config-generator",
    "name": "SSH Config Generator",
    "category": "Config File Generators",
    "description": "Generate ~/.ssh/config host blocks with identity file, port, agent forwarding, and bastion jump host.",
    "keywords": [
      "SSH Config File Maker",
      "ssh config generator",
      "ssh",
      "config",
      "host",
      "identityfile",
      "proxyjump",
      "bastion"
    ],
    "kind": "text",
    "path": "./devops/ssh-config-generator.ts"
  },
  {
    "id": "ssh-key-generator",
    "name": "SSH Key Generator",
    "category": "Encryption & Keys",
    "description": "Generate Ed25519 or ECDSA P-256 SSH public keys and PKCS#8 PEM private keys using WebCrypto.",
    "keywords": [
      "ssh",
      "ed25519",
      "ecdsa",
      "nistp256",
      "public key",
      "keygen",
      "pkcs8"
    ],
    "kind": "text",
    "path": "./security/ssh-key-generator.ts"
  },
  {
    "id": "x509-decoder",
    "name": "SSL Certificate & CSR Decoder",
    "category": "Encryption & Keys",
    "description": "Decode PEM or DER-encoded X.509 certificates and PKCS#10 CSRs (subject, issuer, serial, validity, public key, SANs).",
    "keywords": [
      "Read an SSL Certificate / CSR",
      "x.509 certificate & csr decoder",
      "x509",
      "certificate",
      "csr",
      "pem",
      "der",
      "asn1",
      "ssl",
      "tls",
      "san"
    ],
    "kind": "text",
    "path": "./security/x509-decoder.ts"
  },
  {
    "id": "stopwatch-timer",
    "name": "Stopwatch & Countdown Timer",
    "category": "Date & Time",
    "description": "A stopwatch with laps and a countdown timer with an alarm sound, accurate to the millisecond.",
    "keywords": [
      "chronometer",
      "stopwatch",
      "countdown",
      "timer",
      "lap",
      "alarm",
      "pomodoro"
    ],
    "kind": "custom",
    "path": "./browser/stopwatch-timer.ts"
  },
  {
    "id": "string-escape",
    "name": "String Escaper for Code",
    "category": "Code Generation",
    "description": "Escape or unescape strings for JS/TS, C#, Python, or Regular Expressions.",
    "keywords": [
      "Escape Text for Code (JS, C#, SQL…)",
      "string escape / unescape",
      "escape",
      "unescape",
      "string",
      "javascript",
      "csharp",
      "python",
      "regex"
    ],
    "kind": "text",
    "path": "./text/string-escape.ts"
  },
  {
    "id": "ip-cidr",
    "name": "Subnet Calculator (CIDR)",
    "category": "IP & Network",
    "description": "Calculate network, broadcast, netmask, wildcard, usable host range, and host count from an IPv4 CIDR.",
    "keywords": [
      "IP Subnet Calculator (CIDR)",
      "ipv4 subnet / cidr calculator",
      "ip",
      "ipv4",
      "cidr",
      "subnet",
      "netmask",
      "broadcast",
      "wildcard",
      "network"
    ],
    "kind": "text",
    "path": "./network/ip-cidr.ts"
  },
  {
    "id": "substring-code",
    "name": "Substring Code Generator",
    "category": "Code Generation",
    "description": "Pick part of a text by position, by length, or between two markers, see exactly which characters and positions you got, and get the matching code in JavaScript, Python, C#, Java, Go, PHP, Ruby, Rust, Swift, SQL, Excel, Bash and PowerShell.",
    "keywords": [
      "Substring Picker & Code Generator (slice, Substring, MID)",
      "substring",
      "slice",
      "substr",
      "mid excel",
      "string index",
      "extract text between",
      "character position",
      "substring code generator"
    ],
    "kind": "text",
    "path": "./text/substring-code.ts"
  },
  {
    "id": "svg-optimiser",
    "name": "SVG Optimiser",
    "category": "Images",
    "description": "Minify and optimise SVG markup locally using SVGO.",
    "keywords": [
      "Shrink SVG Files",
      "svg optimiser",
      "svg",
      "svgo",
      "optimise",
      "optimize",
      "minify",
      "vector",
      "compress"
    ],
    "kind": "text",
    "path": "./images/svg-optimiser.ts"
  },
  {
    "id": "svg-data-uri",
    "name": "SVG to Data URI Converter",
    "category": "Images",
    "description": "Turn SVG markup into a compact data URI for CSS backgrounds, <img src> or JSX — URL-encoded (smaller than Base64) or Base64.",
    "keywords": [
      "SVG → CSS / Data URI",
      "svg → data uri / css",
      "svg",
      "data uri",
      "css",
      "background",
      "inline",
      "base64",
      "icon",
      "url encode"
    ],
    "kind": "text",
    "path": "./images/svg-data-uri.ts"
  },
  {
    "id": "symbol-picker",
    "name": "Symbol Picker",
    "category": "Characters & Symbols",
    "description": "Copy bullets and dots, check marks, arrows, dashes, smart quotes, invisible spaces, currency, maths, fractions, superscripts, box drawing, keyboard keys and Greek letters. Shows each symbol’s HTML, CSS, JS, URL and UTF-8 codes.",
    "keywords": [
      "Special Characters & Symbols (• ✓ → – © ₹)",
      "special characters",
      "symbols",
      "bullet point",
      "dot",
      "tick",
      "check mark",
      "arrow",
      "em dash",
      "en dash",
      "copy paste symbols",
      "nbsp",
      "zero width space",
      "superscript",
      "degree",
      "copyright",
      "rupee"
    ],
    "kind": "custom",
    "path": "./text/symbol-picker.ts"
  },
  {
    "id": "systemd-generator",
    "name": "systemd Service File Generator",
    "category": "Config File Generators",
    "description": "Generate Linux systemd .service unit files for background daemons and web services.",
    "keywords": [
      "Linux Service File Maker (systemd)",
      "systemd service generator",
      "systemd",
      "service",
      "unit",
      "linux",
      "daemon",
      "systemctl"
    ],
    "kind": "text",
    "path": "./devops/systemd-generator.ts"
  },
  {
    "id": "tabs-spaces",
    "name": "Tabs & Spaces Converter",
    "category": "Text Editing",
    "description": "Convert tabs to spaces or spaces to tabs using a configurable tab size.",
    "keywords": [
      "Tabs ↔ Spaces",
      "tabs & spaces converter",
      "tabs",
      "spaces",
      "indent",
      "indentation",
      "convert"
    ],
    "kind": "text",
    "path": "./text/tabs-spaces.ts"
  },
  {
    "id": "text-chunker",
    "name": "Text Chunker for AI (RAG)",
    "category": "AI Helpers",
    "description": "Split long documents into overlapping chunks for RAG and LLM pipelines.",
    "keywords": [
      "Split Text into Chunks (for AI / RAG)",
      "text chunker",
      "chunk",
      "split",
      "rag",
      "overlap",
      "document",
      "embedding",
      "llm",
      "text"
    ],
    "kind": "text",
    "path": "./ai/text-chunker.ts"
  },
  {
    "id": "text-cleaner",
    "name": "Text Cleaner",
    "category": "Text Editing",
    "description": "Clean up text by trimming lines, collapsing multiple spaces, removing empty lines, and removing extra line breaks.",
    "keywords": [
      "Clean Up Text (Spaces, Blank Lines)",
      "text cleaner",
      "clean",
      "trim",
      "whitespace",
      "spaces",
      "empty lines",
      "normalize"
    ],
    "kind": "text",
    "path": "./text/text-cleaner.ts"
  },
  {
    "id": "text-diff",
    "name": "Text Compare (Diff)",
    "category": "Text Analysis & Compare",
    "description": "Compare two texts line by line and highlight additions and removals.",
    "keywords": [
      "Compare Two Texts",
      "text diff checker",
      "diff",
      "compare",
      "text",
      "patch",
      "changes"
    ],
    "kind": "custom",
    "path": "./text/text-diff.ts"
  },
  {
    "id": "text-repeater",
    "name": "Text Repeater",
    "category": "Text Editing",
    "description": "Repeat input text N times with an optional separator.",
    "keywords": [
      "Repeat Text",
      "text repeater",
      "repeat",
      "multiply",
      "duplicate",
      "text",
      "times"
    ],
    "kind": "text",
    "path": "./text/text-repeater.ts"
  },
  {
    "id": "reverse-text",
    "name": "Text Reverser",
    "category": "Text Editing",
    "description": "Reverse characters, words, or lines in text.",
    "keywords": [
      "Reverse Text",
      "reverse",
      "flip",
      "backwards",
      "characters",
      "words",
      "lines"
    ],
    "kind": "text",
    "path": "./text/reverse-text.ts"
  },
  {
    "id": "text-to-ascii-table",
    "name": "Text to ASCII Table",
    "category": "HTML, Markdown & Tables",
    "description": "Turn CSV, TSV, pipe or space separated text into a plain-text table with ASCII, box-drawing, Markdown or borderless style.",
    "keywords": [
      "ascii table generator",
      "text table",
      "plain text table",
      "box drawing table",
      "csv to table",
      "tsv",
      "format table"
    ],
    "kind": "text",
    "path": "./convert/text-to-ascii-table.ts"
  },
  {
    "id": "text-binary",
    "name": "Text to Binary Converter",
    "category": "Encoding & Decoding",
    "description": "Convert UTF-8 text to 8-bit binary representation or decode binary back to text.",
    "keywords": [
      "Text ↔ Binary (0s and 1s)",
      "text <-> binary",
      "binary",
      "bits",
      "01",
      "utf8",
      "encode",
      "decode"
    ],
    "kind": "text",
    "path": "./encoding/text-binary.ts"
  },
  {
    "id": "hex-codec",
    "name": "Text to Hex Converter",
    "category": "Encoding & Decoding",
    "description": "Convert UTF-8 text to hexadecimal bytes or decode hex back to UTF-8 text.",
    "keywords": [
      "Text ↔ Hex",
      "hex encode / decode",
      "hex",
      "hexadecimal",
      "encode",
      "decode",
      "utf8"
    ],
    "kind": "text",
    "path": "./encoding/hex.ts"
  },
  {
    "id": "timezone-converter",
    "name": "Time Zone Converter",
    "category": "Date & Time",
    "description": "Convert a date/time string across major IANA timezones using Intl.DateTimeFormat.",
    "keywords": [
      "timezone converter",
      "timezone",
      "time",
      "zone",
      "utc",
      "ist",
      "est",
      "pst",
      "iana",
      "intl"
    ],
    "kind": "text",
    "path": "./datetime/timezone-converter.ts"
  },
  {
    "id": "toml-formatter",
    "name": "TOML Formatter & Validator",
    "category": "Code Formatters",
    "description": "Format and validate TOML configuration files.",
    "keywords": [
      "TOML Pretty Print & Validate",
      "toml formatter",
      "toml",
      "pretty",
      "beautify",
      "format",
      "validate",
      "config",
      "cargo",
      "pyproject"
    ],
    "kind": "text",
    "path": "./formatters/toml-formatter.ts"
  },
  {
    "id": "toml-json",
    "name": "TOML to JSON Converter",
    "category": "Data Conversion",
    "description": "Convert between TOML and JSON formats.",
    "keywords": [
      "TOML ↔ JSON",
      "toml",
      "json",
      "convert",
      "cargo",
      "pyproject"
    ],
    "kind": "text",
    "path": "./convert/toml-json.ts"
  },
  {
    "id": "typescript-formatter",
    "name": "TypeScript Formatter",
    "category": "Code Formatters",
    "description": "Format TypeScript, TSX (React) and modern JavaScript with Prettier: indentation, line wrapping, quotes, semicolons and trailing commas. Syntax errors show the line and column.",
    "keywords": [
      "TypeScript / TSX Pretty Print (Prettier)",
      "typescript formatter",
      "ts beautifier",
      "tsx formatter",
      "prettier",
      "react formatter",
      "format typescript",
      "javascript prettier"
    ],
    "kind": "text",
    "path": "./formatters/typescript-formatter.ts"
  },
  {
    "id": "ulid-generator",
    "name": "ULID Generator",
    "category": "Generators & IDs",
    "description": "Generate lexicographically sortable Crockford Base32 ULIDs.",
    "keywords": [
      "ULID Generator (sortable IDs)",
      "ulid generator",
      "ulid",
      "id",
      "identifier",
      "monotonic",
      "base32",
      "crockford",
      "sortable"
    ],
    "kind": "text",
    "path": "./generators/ulid.ts"
  },
  {
    "id": "unicode-converter",
    "name": "Unicode Character Converter",
    "category": "Characters & Symbols",
    "description": "Type or paste a character to see it in every notation: Unicode U+0026, HTML &amp; &#38; &#x26;, CSS \\26, JavaScript \\u0026, Python, Java/C#, URL %26, UTF-8/UTF-16/UTF-32 bytes. Or paste any of those notations, mixed, to get the characters back.",
    "keywords": [
      "Unicode Character Converter (& → &amp; \\u0026 %26 U+0026…)",
      "unicode converter",
      "unicode to text",
      "text to unicode",
      "html entity",
      "ampersand",
      "code point",
      "u+",
      "utf-8 bytes",
      "utf-16",
      "escape sequence",
      "character code",
      "decode \\u",
      "&amp;",
      "percent encoding",
      "char code"
    ],
    "kind": "text",
    "path": "./encoding/unicode-converter.ts"
  },
  {
    "id": "unicode-inspector",
    "name": "Unicode Character Inspector",
    "category": "Characters & Symbols",
    "description": "See every character’s code point, decimal value, UTF-8 and UTF-16 bytes, HTML entity and type — handy for odd characters and emoji.",
    "keywords": [
      "Inspect Characters (Unicode Code Points)",
      "unicode character inspector",
      "unicode",
      "code point",
      "utf-8",
      "utf-16",
      "bytes",
      "emoji",
      "character",
      "charcode",
      "inspect"
    ],
    "kind": "text",
    "path": "./encoding/unicode-inspector.ts"
  },
  {
    "id": "unicode-escape",
    "name": "Unicode Escape & Unescape",
    "category": "Encoding & Decoding",
    "description": "Escape text to \\uXXXX / \\u{XXXXX} sequences or unescape back to text.",
    "keywords": [
      "Unicode Escapes ↔ Text (\\u00e9)",
      "unicode escape / unescape",
      "unicode",
      "escape",
      "unescape",
      "codepoint",
      "utf16"
    ],
    "kind": "text",
    "path": "./encoding/unicode-escape.ts"
  },
  {
    "id": "unit-converter",
    "name": "Unit Converter",
    "category": "Numbers & Maths",
    "description": "Convert engineering and developer units across length, weight, temperature, time, angle, and speed.",
    "keywords": [
      "Unit Converter (length, weight, temperature…)",
      "unit converter",
      "unit",
      "convert",
      "length",
      "weight",
      "temperature",
      "time",
      "angle",
      "speed",
      "km",
      "mph"
    ],
    "kind": "text",
    "path": "./datetime/unit-converter.ts"
  },
  {
    "id": "unix-timestamp",
    "name": "Unix Timestamp Converter",
    "category": "Date & Time",
    "description": "Convert between Unix timestamps (seconds or milliseconds) and ISO/UTC/Local date strings.",
    "keywords": [
      "Unix Timestamp ↔ Date",
      "unix timestamp converter",
      "unix",
      "epoch",
      "timestamp",
      "date",
      "time",
      "seconds",
      "milliseconds",
      "iso"
    ],
    "kind": "text",
    "path": "./datetime/unix-timestamp.ts"
  },
  {
    "id": "url-codec",
    "name": "URL Encoder & Decoder",
    "category": "Encoding & Decoding",
    "description": "Percent-encode or decode URLs and query components.",
    "keywords": [
      "URL Encode / Decode (%20)",
      "url encode / decode",
      "url",
      "uri",
      "percent",
      "encodeURIComponent",
      "encodeURI",
      "decode"
    ],
    "kind": "text",
    "path": "./encoding/url-codec.ts"
  },
  {
    "id": "url-parser",
    "name": "URL Parser & Builder",
    "category": "HTTP & APIs",
    "description": "Parse a URL into protocol, host, port, pathname, hash, and query parameters JSON.",
    "keywords": [
      "Break a URL into Parts",
      "url parser",
      "url",
      "uri",
      "parse",
      "query",
      "protocol",
      "host",
      "pathname",
      "hash"
    ],
    "kind": "text",
    "path": "./convert/url-parser.ts"
  },
  {
    "id": "url-slug",
    "name": "URL Slug Generator",
    "category": "Encoding & Decoding",
    "description": "Convert titles or text into clean URL slugs with accent stripping.",
    "keywords": [
      "Title → URL Slug",
      "url slug generator",
      "slug",
      "url",
      "permalink",
      "kebab",
      "snake",
      "normalize"
    ],
    "kind": "text",
    "path": "./encoding/url-slug.ts"
  },
  {
    "id": "user-agent-parser",
    "name": "User-Agent Parser",
    "category": "HTTP & APIs",
    "description": "Parse HTTP User-Agent strings into browser, engine, OS, device, and CPU details.",
    "keywords": [
      "Read a Browser User-Agent",
      "user-agent parser",
      "user-agent",
      "ua",
      "browser",
      "os",
      "device",
      "parser",
      "http"
    ],
    "kind": "text",
    "path": "./network/user-agent-parser.ts"
  },
  {
    "id": "uuid-generator",
    "name": "UUID / GUID Generator",
    "category": "Generators & IDs",
    "description": "Generate random UUID v4 or time-ordered UUID v7 identifiers.",
    "keywords": [
      "uuid",
      "guid",
      "v4",
      "v7",
      "id",
      "identifier",
      "random"
    ],
    "kind": "text",
    "path": "./generators/uuid.ts"
  },
  {
    "id": "uuid-parser",
    "name": "UUID Decoder",
    "category": "Generators & IDs",
    "description": "Inspect any UUID (v1 through v7), extracting version, variant, embedded timestamp (v1, v6, v7), clock sequence, and node/random bits.",
    "keywords": [
      "Read a UUID (Version & Time)",
      "uuid parser (v1–v7)",
      "uuid",
      "guid",
      "v1",
      "v4",
      "v7",
      "timestamp",
      "parse",
      "inspect",
      "rfc9562"
    ],
    "kind": "text",
    "path": "./security/uuid-parser.ts"
  },
  {
    "id": "camera-tester",
    "name": "Webcam Tester",
    "category": "Device Tests",
    "description": "Check a webcam: live preview, choose the camera, real resolution and measured frames per second, mirror, and save a snapshot.",
    "keywords": [
      "Webcam Tester (resolution, frame rate, snapshot)",
      "webcam test",
      "camera test",
      "test camera",
      "fps",
      "resolution"
    ],
    "kind": "custom",
    "path": "./browser/camera-tester.ts"
  },
  {
    "id": "websocket-client",
    "name": "WebSocket Tester",
    "category": "HTTP & APIs",
    "description": "Connect to ws:// or wss:// endpoints, send messages, and inspect a timestamped message log.",
    "keywords": [
      "websocket client",
      "websocket",
      "ws",
      "wss",
      "socket",
      "realtime",
      "network",
      "client"
    ],
    "kind": "custom",
    "path": "./network/websocket-client.ts"
  },
  {
    "id": "wifi-qr",
    "name": "Wi-Fi QR Code Generator",
    "category": "Barcodes, QR & Labels",
    "description": "Make a QR code that joins a Wi-Fi network when scanned with a phone camera (WPA/WPA2/WPA3, WEP, open or hidden networks). Print it for guests.",
    "keywords": [
      "Wi-Fi QR Code Maker",
      "wifi qr code generator",
      "wifi",
      "wi-fi",
      "qr",
      "wpa",
      "guest network",
      "password"
    ],
    "kind": "custom",
    "path": "./images/wifi-qr.ts"
  },
  {
    "id": "troubleshooting-commands",
    "name": "Windows & Linux Command Finder",
    "category": "Shell, Git & Scheduling",
    "description": "Searchable cheat sheet of everyday network and system commands (ping, ipconfig, nslookup, netstat, ss, tracert, df, top, journalctl…) for Windows and Linux: what each does, how to use it and what to look for. Includes step-by-step fixes for common problems.",
    "keywords": [
      "Windows & Linux Commands: Troubleshooting, Files, Text, Git & Docker",
      "cheat sheet",
      "commands",
      "troubleshooting",
      "windows",
      "linux",
      "cmd",
      "powershell",
      "bash",
      "ping",
      "ipconfig",
      "ifconfig",
      "nslookup",
      "dig",
      "netstat",
      "ss",
      "tracert",
      "traceroute",
      "port in use",
      "no internet",
      "disk full",
      "firewall",
      "journalctl",
      "event viewer"
    ],
    "kind": "custom",
    "path": "./network/troubleshooting-commands.ts"
  },
  {
    "id": "fluent-icons",
    "name": "Windows Fluent Icon Browser",
    "category": "Images",
    "description": "Browse the Windows icon fonts (Segoe Fluent Icons, Segoe MDL2 Assets) installed on this computer and copy each glyph as XAML, C#, HTML or CSS code.",
    "keywords": [
      "Segoe Fluent / MDL2 Icon Browser",
      "segoe mdl2",
      "fluent icons",
      "xaml glyph",
      "fonticon",
      "winui icons",
      "windows icons",
      "e700"
    ],
    "kind": "custom",
    "path": "./images/fluent-icons.ts"
  },
  {
    "id": "word-counter",
    "name": "Word & Character Counter",
    "category": "Text Analysis & Compare",
    "description": "Count characters, words, sentences, paragraphs, lines, UTF-8 bytes, and estimated reading time.",
    "keywords": [
      "Word & Character Count",
      "word & character counter",
      "word",
      "character",
      "count",
      "sentence",
      "paragraph",
      "bytes",
      "reading time"
    ],
    "kind": "text",
    "path": "./text/word-counter.ts"
  },
  {
    "id": "word-frequency",
    "name": "Word Frequency Counter",
    "category": "Text Analysis & Compare",
    "description": "Count how often each word appears, most frequent first, with percentages and reading time.",
    "keywords": [
      "Most Used Words",
      "word frequency counter",
      "word",
      "frequency",
      "count",
      "occurrences",
      "keyword",
      "density",
      "reading time",
      "top words"
    ],
    "kind": "text",
    "path": "./text/word-frequency.ts"
  },
  {
    "id": "working-days",
    "name": "Working Days Calculator",
    "category": "Date & Time",
    "description": "Count business/working days (Monday–Friday) between two dates (one per line).",
    "keywords": [
      "Working Days Between Dates",
      "working days counter",
      "working",
      "business",
      "days",
      "weekdays",
      "date",
      "schedule",
      "mon-fri"
    ],
    "kind": "text",
    "path": "./datetime/working-days.ts"
  },
  {
    "id": "xml-escape-strip",
    "name": "XML Escape & Comment Remover",
    "category": "XML Tools",
    "description": "Escape or unescape XML entities, or strip <!-- comments --> from XML.",
    "keywords": [
      "XML Escape / Remove Comments",
      "xml escape / strip comments",
      "xml",
      "escape",
      "unescape",
      "entities",
      "strip",
      "comments",
      "sanitize"
    ],
    "kind": "text",
    "path": "./xml/xml-escape-strip.ts"
  },
  {
    "id": "xml-formatter",
    "name": "XML Formatter & Validator",
    "category": "XML Tools",
    "description": "Format, minify, and validate XML documents.",
    "keywords": [
      "XML Pretty Print / Beautify, Minify & Validate",
      "xml formatter",
      "pretty xml",
      "xml beautifier",
      "pretty print",
      "xml",
      "format",
      "minify",
      "validate",
      "pretty",
      "beautify"
    ],
    "kind": "text",
    "path": "./formatters/xml-formatter.ts"
  },
  {
    "id": "xml-csv",
    "name": "XML to CSV Converter",
    "category": "Data Conversion",
    "description": "Convert between XML records and CSV tables.",
    "keywords": [
      "XML ↔ CSV",
      "xml",
      "csv",
      "convert",
      "table",
      "rows"
    ],
    "kind": "text",
    "path": "./convert/xml-csv.ts"
  },
  {
    "id": "xml-workbench",
    "name": "XML Validator & XSLT Transformer",
    "category": "XML Tools",
    "description": "Validate XML against an XSD schema or transform it with an XSLT 1.0 stylesheet, using the real libxml2 and libxslt engines in your browser (Chrome and Edge included, no helper needed).",
    "keywords": [
      "XML Validate & Transform (XSD, XSLT)",
      "xml xsd & xslt workbench",
      "xml",
      "xsd",
      "xslt",
      "schema",
      "validate",
      "transform",
      "stylesheet"
    ],
    "kind": "custom",
    "path": "./xml/xml-workbench.ts"
  },
  {
    "id": "xpath-tester",
    "name": "XPath Query Tester",
    "category": "XML Tools",
    "description": "Evaluate XPath 1.0 expressions against XML documents.",
    "keywords": [
      "XPath Tester (Query XML)",
      "xpath 1.0 tester",
      "xml",
      "xpath",
      "query",
      "selector",
      "dom",
      "xmldom"
    ],
    "kind": "text",
    "path": "./xml/xpath-tester.ts"
  },
  {
    "id": "xsd-generator",
    "name": "XSD Schema Generator",
    "category": "XML Tools",
    "description": "Infer an XSD 1.0 schema from a sample XML document.",
    "keywords": [
      "XML → XSD Schema",
      "xsd 1.0 schema generator",
      "xml",
      "xsd",
      "schema",
      "generate",
      "infer",
      "validation"
    ],
    "kind": "text",
    "path": "./xml/xsd-generator.ts"
  },
  {
    "id": "yaml-formatter",
    "name": "YAML Formatter & Validator",
    "category": "Code Formatters",
    "description": "Format, validate, and optionally sort keys in YAML documents.",
    "keywords": [
      "YAML Pretty Print & Validate",
      "yaml formatter",
      "yaml",
      "yml",
      "pretty",
      "beautify",
      "format",
      "validate",
      "lint",
      "sort"
    ],
    "kind": "text",
    "path": "./formatters/yaml-formatter.ts"
  },
  {
    "id": "yaml-merge-minify",
    "name": "YAML Merge, Compare & Minify",
    "category": "Data Conversion",
    "description": "Deep-merge multi-document YAML, summarize diffs between two YAML docs, or minify YAML.",
    "keywords": [
      "yaml merge / diff / minify",
      "yaml",
      "merge",
      "diff",
      "minify",
      "multi-document",
      "flow"
    ],
    "kind": "text",
    "path": "./codegen/yaml-merge-minify.ts"
  },
  {
    "id": "yaml-toml",
    "name": "YAML to TOML Converter",
    "category": "Data Conversion",
    "description": "Convert between YAML and TOML configuration formats.",
    "keywords": [
      "YAML ↔ TOML",
      "yaml",
      "yml",
      "toml",
      "convert",
      "config"
    ],
    "kind": "text",
    "path": "./convert/yaml-toml.ts"
  },
  {
    "id": "yaml-xml",
    "name": "YAML to XML Converter",
    "category": "Data Conversion",
    "description": "Convert between YAML and XML formats.",
    "keywords": [
      "YAML ↔ XML",
      "yaml",
      "yml",
      "xml",
      "convert"
    ],
    "kind": "text",
    "path": "./convert/yaml-xml.ts"
  }
];
