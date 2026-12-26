# Soikat Obfuscator

A JS-Fuck style JavaScript obfuscator: static frontend (`index.html`) +
a Vercel serverless backend (`api/obfuscate.js`). The obfuscation
engine itself is from the open-source
https://github.com/nbsp1221/javascript-obfuscator (MIT License),
refactored so each request gets isolated state.

## Repo structure

```
index.html             <- frontend (served as the site's homepage)
api/obfuscate.js       <- POST /api/obfuscate serverless function
lib/js-obfuscator.js   <- obfuscation engine (createEngine factory)
package.json
vercel.json            <- function memory/timeout config
LICENSE
.gitignore
README.md
```

## Deploy

1. Push this repo to GitHub.
2. Go to https://vercel.com/new, import the repo, keep the defaults
   (Framework Preset: "Other"), and deploy.
3. Vercel serves `index.html` at `/` and `api/obfuscate.js` at
   `/api/obfuscate` automatically - no build step needed.

## Request format

`POST /api/obfuscate`, JSON body:

```json
{
  "code": "alert(1)",
  "useVariable": true,
  "nodejs": false,
  "iterationCount": 50,
  "variableCandidates": "",
  "upperCase": true,
  "lowerCase": true,
  "number": false,
  "space": false,
  "dollar": false,
  "percent": false,
  "asterisk": false,
  "underscore": false,
  "equals": false,
  "singleQuotes": false,
  "doubleQuotes": false,
  "backtick": false,
  "dot": false,
  "slash": false,
  "backslash": false,
  "curlyBrackets": false,
  "angleBrackets": false
}
```

Only `code` is required; every other field falls back to the same
default the frontend already uses.

## Response

```json
{ "success": true, "result": "...obfuscated code..." }
```

or on error:

```json
{ "success": false, "error": "message" }
```

## Limits

`api/obfuscate.js` caps input size (200,000 chars) and `iterationCount`
(300) so a single request can't tie up a serverless instance for too
long - raise `MAX_CODE_LENGTH` / `MAX_ITERATION_COUNT` there if you need
more headroom.
