import {spawnSync} from 'node:child_process';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
const project='quiznova-priti-2026',app='1:337572900351:web:2a7b319f0601deeaee0bca';
const args=['apps:sdkconfig','WEB',app,'--project',project,'--json'];
const account=process.argv.indexOf('--account');if(account>=0&&process.argv[account+1])args.push('--account',process.argv[account+1]);
const r=spawnSync(process.platform==='win32'?'firebase.cmd':'firebase',args,{encoding:'utf8',shell:process.platform==='win32'});if(r.status!==0)throw Error('Firebase configuration lookup failed. Authenticate with Firebase CLI first.');
const j=JSON.parse(r.stdout),c=j.result?.sdkConfig||j.result;if(c?.projectId!==project)throw Error('Unexpected Firebase project.');
const values={VITE_FIREBASE_API_KEY:c.apiKey,VITE_FIREBASE_AUTH_DOMAIN:c.authDomain,VITE_FIREBASE_PROJECT_ID:c.projectId,VITE_FIREBASE_MESSAGING_SENDER_ID:c.messagingSenderId,VITE_FIREBASE_APP_ID:c.appId,VITE_USE_FIREBASE_EMULATORS:'false',VITE_GEMINI_MODEL:'gemini-3.5-flash-lite'};
if(existsSync('.env.local')){const old=readFileSync('.env.local','utf8');const pid=old.match(/^VITE_FIREBASE_PROJECT_ID=(.+)$/m)?.[1]?.trim();if(pid&&pid!==project)throw Error('Existing .env.local belongs to a different project; it was not changed.');const site=old.match(/^VITE_FIREBASE_APPCHECK_SITE_KEY=(.*)$/m)?.[1]?.trim();if(site)values.VITE_FIREBASE_APPCHECK_SITE_KEY=site;}
writeFileSync('.env.local',Object.entries(values).map(([k,v])=>k+'='+(v||'')).join('\n')+'\n',{mode:0o600});console.log('Saved public Firebase web config to .env.local for '+project+'. No secrets or billing changes.');
