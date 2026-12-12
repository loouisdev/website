import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [html, app, features, vercel, packageJson] = await Promise.all([
  readFile(new URL("../promptflow/index.html", import.meta.url), "utf8"),
  readFile(new URL("../promptflow/app.js", import.meta.url), "utf8"),
  readFile(new URL("../promptflow/features.js", import.meta.url), "utf8"),
  readFile(new URL("../vercel.json", import.meta.url), "utf8"),
  readFile(new URL("../package.json", import.meta.url), "utf8")
]);

test("PromptFlow exposes no account, signup, public or team UI", () => {
  for (const phrase of ["accountDialog","resetPasswordDialog","data-auth-mode","Mon compte","Bibliothèque publique","Espaces d’équipe","shareDialog","sharedPromptDialog"]) {
    assert.equal(html.includes(phrase), false, phrase);
  }
  assert.match(html, /Enregistré sur cet appareil/);
});

test("PromptFlow stores and operates locally without auth or cloud calls", () => {
  for (const phrase of ["authClient","signedInUser","/api/promptflow","/api/workspaces","Neon Auth","fetch("]) {
    assert.equal(app.includes(phrase), false, phrase);
  }
  assert.match(app, /localStorage\.setItem/);
  assert.match(app, /function exportBackup/);
  assert.match(app, /function importBackup/);
  assert.match(app, /function savePrompt/);
  assert.match(app, /function parseVariableDefinitions/);
});

test("the template gallery contains no team or account functionality", () => {
  for (const phrase of ["/api/workspaces","workspaceRequest","workspaceInvite","signIn","signUp","inviteToWorkspace"]) {
    assert.equal(features.includes(phrase), false, phrase);
  }
  assert.match(features, /const TEMPLATE_SET/);
  assert.match(features, /function scorePrompt/);
});

test("Vercel no longer proxies Neon Auth", () => {
  const config = JSON.parse(vercel);
  assert.equal(config.rewrites, undefined);
  assert.equal(JSON.parse(packageJson).dependencies?.["@neondatabase/serverless"], undefined);
});
