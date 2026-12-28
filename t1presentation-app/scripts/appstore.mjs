// App Store Connect helper for the "Tuhfah Slides iPhone release" workflow, which runs
// on GitHub's Mac. It uses these repository secrets:
//
//   APPSTORE_KEY_ID      the App Store Connect API key's Key ID
//   APPSTORE_ISSUER_ID   the Issuer ID shown above the keys
//   APPSTORE_API_KEY     the whole text of the downloaded AuthKey_XXXX.p8 file
//   TUHFAH_KEY_PASSWORD  the password that also locks the Android upload key
//
// The API key needs the Admin role (App Store Connect > Users and Access > Integrations >
// App Store Connect API > Team Keys), because it makes the signing certificate.
//
//   node scripts/appstore.mjs prepare <dir>
//       registers the bundle id the first time, checks the app exists in App Store
//       Connect, makes the Apple Distribution certificate the first time (and again when
//       it expires) and keeps it in ios/distribution.p12.enc, locked with the password,
//       then writes <dir>/distribution.p12 and a fresh <dir>/appstore.mobileprovision.
//       Outputs (for GitHub): team_id, profile_name, profile_uuid, new_certificate.
//   node scripts/appstore.mjs sign-project <team_id> <profile_name>
//       sets the app target's Release signing to that certificate and profile
//       (only on the build machine; the change is never committed).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUNDLE_ID = 'com.diinislaam.tuhfahslides';
const APP_NAME = 'Tuhfah Slides';
const API = process.env.APPSTORE_API_BASE || 'https://api.appstoreconnect.apple.com';
const ENC = path.join(APP, 'ios/distribution.p12.enc');
const INFO = path.join(APP, 'ios/distribution.json');
/* macOS's own openssl makes .p12 files the Mac keychain can open */
const OPENSSL = process.env.OPENSSL_BIN || (fs.existsSync('/usr/bin/openssl') ? '/usr/bin/openssl' : 'openssl');

function fail(message) {
  console.log(`::error::${message.replace(/\n/g, '%0A')}`);
  process.exit(1);
}
function output(name, value) {
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `${name}=${value}\n`);
  console.log(`${name}: ${value}`);
}

/* ---- App Store Connect API: a short-lived ES256 token signed with the .p8 key ---- */
export function token(keyId, issuerId, p8, now = Math.floor(Date.now() / 1000)) {
  const b64 = v => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');
  const head = b64({ alg: 'ES256', kid: keyId, typ: 'JWT' });
  const body = b64({ iss: issuerId, iat: now, exp: now + 15 * 60, aud: 'appstoreconnect-v1' });
  const sig = crypto.sign('sha256', Buffer.from(`${head}.${body}`), { key: p8, dsaEncoding: 'ieee-p1363' });
  return `${head}.${body}.${sig.toString('base64url')}`;
}
let jwt = '';
async function api(method, route, body) {
  const res = await fetch(API + route, {
    method,
    headers: { Authorization: `Bearer ${jwt}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 404 && method === 'GET') return null;
  const text = await res.text();
  if (!res.ok) {
    let detail = text;
    try { detail = JSON.parse(text).errors.map(e => `${e.title}: ${e.detail}`).join('; '); } catch (e) {}
    if (res.status === 401) fail(`App Store Connect refused the API key (401). Check APPSTORE_KEY_ID, APPSTORE_ISSUER_ID and that APPSTORE_API_KEY is the whole .p8 text. ${detail}`);
    if (res.status === 403) fail(`The API key may not do this (403): give it the Admin role. ${detail}`);
    fail(`App Store Connect ${method} ${route} failed (${res.status}): ${detail}`);
  }
  return text ? JSON.parse(text) : {};
}

/* ---- the certificate is kept in the repository, locked with the password ---- */
export function lock(data, password) {
  const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12);
  const key = crypto.scryptSync(password, salt, 32, { N: 1 << 16, r: 8, p: 1, maxmem: 256 * 1024 * 1024 });
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const out = Buffer.concat([c.update(data), c.final()]);
  return Buffer.concat([Buffer.from('TSIOS1'), salt, iv, c.getAuthTag(), out]);
}
export function unlock(blob, password) {
  if (blob.subarray(0, 6).toString() !== 'TSIOS1') throw new Error('not a locked certificate file');
  const salt = blob.subarray(6, 22), iv = blob.subarray(22, 34), tag = blob.subarray(34, 50);
  const key = crypto.scryptSync(password, salt, 32, { N: 1 << 16, r: 8, p: 1, maxmem: 256 * 1024 * 1024 });
  const d = crypto.createDecipheriv('aes-256-gcm', key, iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(blob.subarray(50)), d.final()]);
}
/* team id, uuid and name from a provisioning profile (its plist sits inside the signed file) */
export function profileInfo(buf) {
  const s = buf.toString('latin1');
  const get = re => (s.match(re) || [])[1];
  return {
    team: get(/<key>TeamIdentifier<\/key>\s*<array>\s*<string>([A-Z0-9]+)<\/string>/),
    uuid: get(/<key>UUID<\/key>\s*<string>([^<]+)<\/string>/),
    name: get(/<key>Name<\/key>\s*<string>([^<]+)<\/string>/),
  };
}

async function makeCertificate(dir, password) {
  const key = path.join(dir, 'distribution.key'), csr = path.join(dir, 'distribution.csr');
  const cer = path.join(dir, 'distribution.pem'), p12 = path.join(dir, 'distribution.p12');
  execFileSync(OPENSSL, ['req', '-new', '-newkey', 'rsa:2048', '-nodes', '-keyout', key, '-out', csr, '-subj', `/CN=${APP_NAME}/O=diinislaam.com`], { stdio: 'pipe' });
  const made = await api('POST', '/v1/certificates', {
    data: { type: 'certificates', attributes: { certificateType: 'DISTRIBUTION', csrContent: fs.readFileSync(csr, 'utf8') } },
  });
  const der = Buffer.from(made.data.attributes.certificateContent, 'base64');
  fs.writeFileSync(cer, `-----BEGIN CERTIFICATE-----\n${der.toString('base64').match(/.{1,64}/g).join('\n')}\n-----END CERTIFICATE-----\n`);
  execFileSync(OPENSSL, ['pkcs12', '-export', '-inkey', key, '-in', cer, '-name', `${APP_NAME} Distribution`, '-out', p12, '-passout', 'env:TUHFAH_KEY_PASSWORD'], { stdio: 'pipe', env: { ...process.env, TUHFAH_KEY_PASSWORD: password } });
  fs.rmSync(key);
  fs.writeFileSync(ENC, lock(fs.readFileSync(p12), password));
  fs.writeFileSync(INFO, JSON.stringify({ id: made.data.id, expires: made.data.attributes.expirationDate, note: 'Apple Distribution certificate for Tuhfah Slides; the locked .p12 next to this file opens with the TUHFAH_KEY_PASSWORD secret.' }, null, 2) + '\n');
  console.log(`made the Apple Distribution certificate ${made.data.id} (until ${made.data.attributes.expirationDate})`);
  return made.data.id;
}

async function prepare(dir) {
  const { APPSTORE_KEY_ID: keyId, APPSTORE_ISSUER_ID: issuer, APPSTORE_API_KEY: p8, TUHFAH_KEY_PASSWORD: password } = process.env;
  const missing = ['APPSTORE_KEY_ID', 'APPSTORE_ISSUER_ID', 'APPSTORE_API_KEY', 'TUHFAH_KEY_PASSWORD'].filter(n => !process.env[n]);
  if (missing.length) fail(`Add these repository secrets first (Settings > Secrets and variables > Actions): ${missing.join(', ')}`);
  try { jwt = token(keyId.trim(), issuer.trim(), p8.trim()); } catch (e) { fail(`APPSTORE_API_KEY is not a valid .p8 key: paste the whole file, from -----BEGIN PRIVATE KEY----- to -----END PRIVATE KEY-----. (${e.message})`); }
  fs.mkdirSync(dir, { recursive: true });

  /* 1. the bundle id */
  const ids = await api('GET', `/v1/bundleIds?filter[identifier]=${BUNDLE_ID}&limit=200`);
  let bundle = (ids?.data || []).find(b => b.attributes.identifier === BUNDLE_ID);
  if (!bundle) {
    bundle = (await api('POST', '/v1/bundleIds', { data: { type: 'bundleIds', attributes: { identifier: BUNDLE_ID, name: APP_NAME, platform: 'IOS' } } })).data;
    console.log(`registered the bundle id ${BUNDLE_ID}`);
  }

  /* 2. the app record (Apple only lets a person create it, on the website) */
  const apps = await api('GET', `/v1/apps?filter[bundleId]=${BUNDLE_ID}`);
  if (!(apps?.data || []).some(a => a.attributes.bundleId === BUNDLE_ID)) {
    fail(`The bundle id ${BUNDLE_ID} is ready. Now create the app once in App Store Connect: Apps > + > New App > iOS, name "${APP_NAME}", language English, bundle ID ${BUNDLE_ID}, SKU tuhfahslides. Then run this workflow again.`);
  }

  /* 3. the certificate: made once, made again when it expires or was revoked */
  let certId = null, fresh = false;
  if (fs.existsSync(ENC) && fs.existsSync(INFO)) {
    const info = JSON.parse(fs.readFileSync(INFO, 'utf8'));
    const cert = await api('GET', `/v1/certificates/${info.id}`);
    const until = cert && new Date(cert.data.attributes.expirationDate);
    if (cert && until > new Date(Date.now() + 7 * 864e5)) certId = info.id;
    else console.log('the saved certificate is expired, revoked or about to expire: making a new one');
  }
  if (!certId) { certId = await makeCertificate(dir, password); fresh = true; }
  let p12;
  try { p12 = unlock(fs.readFileSync(ENC), password); } catch (e) { fail('TUHFAH_KEY_PASSWORD does not open ios/distribution.p12.enc. Use the same password as when it was made.'); }
  fs.writeFileSync(path.join(dir, 'distribution.p12'), p12);

  /* 4. a fresh App Store provisioning profile (old ones made here are removed) */
  const old = await api('GET', `/v1/bundleIds/${bundle.id}/profiles?limit=200`);
  for (const p of old?.data || []) if (p.attributes.name.startsWith(`${APP_NAME} App Store`)) await api('DELETE', `/v1/profiles/${p.id}`);
  const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
  const made = await api('POST', '/v1/profiles', {
    data: {
      type: 'profiles',
      attributes: { name: `${APP_NAME} App Store ${stamp}`, profileType: 'IOS_APP_STORE' },
      relationships: { bundleId: { data: { type: 'bundleIds', id: bundle.id } }, certificates: { data: [{ type: 'certificates', id: certId }] } },
    },
  });
  const profile = Buffer.from(made.data.attributes.profileContent, 'base64');
  fs.writeFileSync(path.join(dir, 'appstore.mobileprovision'), profile);
  const info = profileInfo(profile);
  if (!info.team || !info.uuid) fail('The new provisioning profile could not be read.');
  output('team_id', info.team);
  output('profile_name', info.name);
  output('profile_uuid', info.uuid);
  output('new_certificate', String(fresh));
}

/* App target, Release only: manual signing with the App Store profile */
export function signProject(pbx, team, profile) {
  let changed = 0;
  const out = pbx.replace(/\{\s*isa = XCBuildConfiguration;[\s\S]*?\n\t\t\tname = Release;\n\t\t\}/g, block => {
    if (!block.includes(`PRODUCT_BUNDLE_IDENTIFIER = ${BUNDLE_ID};`)) return block;
    changed++;
    return block
      .replace(/\t+CODE_SIGN_STYLE = \w+;\n/, '')
      .replace(/(\t+)PRODUCT_BUNDLE_IDENTIFIER = /, `$1CODE_SIGN_STYLE = Manual;\n$1CODE_SIGN_IDENTITY = "Apple Distribution";\n$1DEVELOPMENT_TEAM = ${team};\n$1PROVISIONING_PROFILE_SPECIFIER = "${profile}";\n$1PRODUCT_BUNDLE_IDENTIFIER = `);
  });
  if (changed !== 1) throw new Error(`expected the app target's Release settings once, found ${changed}`);
  return out;
}

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'prepare') await prepare(args[0] || 'signing');
else if (cmd === 'sign-project') {
  const file = path.join(APP, 'ios/App/App.xcodeproj/project.pbxproj');
  fs.writeFileSync(file, signProject(fs.readFileSync(file, 'utf8'), args[0], args[1]));
  console.log(`app target Release: signed with "${args[1]}" (team ${args[0]})`);
}
