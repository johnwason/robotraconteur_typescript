// Copyright 2011-2026 Wason Technology, LLC
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//    http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

// The service definition parser and validators can be imported from their TypeScript sources by Node's
// type stripping, without a bundler: no parameter properties, and type-only names imported as types.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");

// The sources import each other as "./X.js"; map that to "./X.ts"
const resolve_hook = "export async function resolve(s, c, n) { try { return await n(s, c); } catch (e) { "
    + "if (s.startsWith(\".\") && s.endsWith(\".js\")) return n(s.slice(0, -3) + \".ts\", c); throw e; } }";
const loader = "import { register } from \"node:module\"; register("
    + JSON.stringify("data:text/javascript," + encodeURIComponent(resolve_hook)) + ");";

function importWithTypeStripping(file: string): { status: number | null; stderr: string }
{
    const url = pathToFileURL(join(root, "src", file)).href;
    return spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings",
        "--import", "data:text/javascript," + encodeURIComponent(loader),
        "--input-type=module", "-e", `await import(${JSON.stringify(url)});`], { encoding: "utf8" });
}

for (const file of ["ServiceDefinition.ts", "ServiceDefinitionValidators.ts"])
{
    test(`${file} imports with Node type stripping`, () =>
    {
        const r = importWithTypeStripping(file);
        assert.equal(r.status, 0, r.stderr);
    });
}
