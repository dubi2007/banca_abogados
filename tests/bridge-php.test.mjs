import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { generateKeyPairSync, randomBytes, sign } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Run PHP without php.ini. The fixture replaces cURL and never contacts a real mailbox.
test('PHP bridge enforces independent controls and records safe audit fields', { skip: !process.env.PHP_BIN }, t => {
  const home = mkdtempSync(join(tmpdir(), 'webmail-fixture-'));
  t.after(() => rmSync(home, {recursive: true, force: true}));
  mkdirSync(join(home, 'api'));
  const { privateKey, publicKey } = generateKeyPairSync('ec', {namedCurve:'prime256v1'});
  let source = readFileSync(new URL('../hosting/recovery.php', import.meta.url), 'utf8')
    .replace(/-----BEGIN PUBLIC KEY-----[\s\S]*?-----END PUBLIC KEY-----/, publicKey.export({format:'pem',type:'spki'}).trim())
    .replace('php://input', 'php://stdin')
    .replace('declare(strict_types=1);', `declare(strict_types=1);
    $_SERVER['HTTPS']='on';
    $_SERVER['HTTP_HOST']='api.faynshteynjuridico.com';
    $_SERVER['REQUEST_METHOD']='POST';
    $_SERVER['REMOTE_ADDR']='192.0.2.8';
    $_SERVER['CONTENT_TYPE']='application/json; charset=utf-8';
    $_SERVER['HTTP_X_RECOVERY_SIGNATURE']=$argv[1];
    const CURLOPT_RETURNTRANSFER=1, CURLOPT_FOLLOWLOCATION=2, CURLOPT_SSL_VERIFYPEER=3,
        CURLOPT_SSL_VERIFYHOST=4, CURLOPT_CONNECTTIMEOUT=5, CURLOPT_TIMEOUT=6,
        CURLOPT_HTTPHEADER=7, CURLOPT_POSTFIELDS=8, CURLINFO_HTTP_CODE=9;
    function curl_init($url) {return $url;}
    function curl_setopt_array($c,$opts) {return true;}
    function curl_setopt($c,$opt,$value) {
        parse_str($value,$fields);
        if (str_ends_with($c,'/delete_pop')) {
            if ($fields !== ['email'=>'fixture','domain'=>'faynshteynjuridico.com']) exit('incorrect delete');
            return true;
        }
        if (str_ends_with($c,'/add_pop')) {
            if ($fields !== ['email'=>'nuevo','domain'=>'faynshteynjuridico.com','password'=>'Test&+% example!',
                'quota'=>'1024','send_welcome_email'=>'0']) exit('incorrect create request');
            return true;
        }
        if ($fields['password'] !== 'Test&+% example!' || $fields['email'] !== 'user@faynshteynjuridico.com') exit('incorrect form');
    }
    function curl_exec($c) {
        if(str_contains($c,'list_pops_with_disk')) return json_encode(['status'=>1,'data'=>[
            ['login'=>'gaa@faynshteynjuridico.com','_diskused'=>0,'_diskquota'=>1048576,'suspended_login'=>0],
            ['login'=>'user@faynshteynjuridico.com','_diskused'=>2097152,'_diskquota'=>4194304,'suspended_login'=>1]
        ]]);
        if(str_contains($c,'list_forwarders')) return '{"status":1,"data":[]}';
        return $GLOBALS['argv'][2];
    }
    function curl_getinfo($c,$o) {return 200;}`);
  // Windows file modes do not expose POSIX permissions.
  if (process.platform === 'win32') source = source.replace('fileperms($private)', '0700').replace('fileperms($credentials)', '0600');
  const file = join(home,'api','recovery.php');
  writeFileSync(file,source);
  const execute = (data, response = '{"result":{"status":1}}') => {
    const body = JSON.stringify(data);
    const sig = sign('sha256', Buffer.from(body), privateKey).toString('base64');
    const run = spawnSync(process.env.PHP_BIN, ['-n', ...(process.platform === 'win32' ?
      ['-d','extension_dir=' + process.env.PHP_EXT,'-d','extension=openssl'] : []), file,sig,response],
      {input:body,encoding:'utf8'});
    assert.equal(run.status,0,run.stderr);
    const output = JSON.parse(run.stdout);
    if (output.result === 'listed') return output.mailboxes;
    if (output.result === 'view') return output.rows;
    return output.result;
  };
  const make = (name='user') => ({aud:'faynshteyn-recovery-v1', ts:Math.floor(Date.now()/1000),
    nonce:randomBytes(24).toString('hex'), action:'reset', email:name+'@faynshteynjuridico.com',
    password:'Test&+% example!', clientIp:'192.0.2.7'});
  assert.equal(execute(null),'invalid');
  assert.equal(execute(make('ADMIN+test')),'protected');
  assert.equal(execute(make('"admin@other.com"')),'invalid');
  assert.equal(execute({...make(),action:'check'}),'configuration');
  writeFileSync(join(home,'webmail-credential.php'),"<?php return 'test_private_token_example';",{mode:0o600});
  assert.equal(execute({...make(),action:'check'}),'ready');
  const actor = 'gaa@faynshteynjuridico.com';
  const admin=(tool,value='',name='user')=>({...make(name),action:'admin-setting',actor,tool,value});
  const usage=execute({...admin('usage'),action:'admin-view'});
  assert.equal(usage[1].used,2097152);
  assert.equal(usage[1].paused,true);
  assert.equal(execute(admin('suspend','','gaa')),'protected');
  assert.equal(execute(admin('forward','other@external.org')),'protected');
  assert.equal(execute(admin('quota','1')),'quota');
  assert.equal(execute(admin('quota','10')),'applied');
  assert.equal(execute(admin('forward',actor)),'applied');
  const history=execute({...admin('history'),action:'admin-view'});
  assert.ok(history.some(row=>row.action==='admin-quota' && row.result==='applied'));
  assert.doesNotMatch(JSON.stringify(history),/Test&|private_token|password|signature/);
  assert.equal(execute({...make(),action:'admin-list'}),'denied');
  assert.deepEqual(execute({...make(),action:'admin-list',actor}, JSON.stringify({status:1,data:[
    {login:actor}, {email:'user@faynshteynjuridico.com'}, {login:'user@other.test'}
  ]})),[actor, 'user@faynshteynjuridico.com']);
  assert.equal(execute({...make('gaa'),action:'admin-reset',actor}),'protected');
  assert.equal(execute({...make('gerencia'),action:'admin-reset',actor}),'protected');
  assert.equal(execute({...make(),action:'admin-reset',actor:'other@example.org'}),'denied');
  assert.equal(execute({...make(),action:'admin-reset',actor}),'changed');
  const create = name => ({...make(name),action:'admin-create',actor});
  assert.equal(execute(create('cpanel')),'protected');
  assert.equal(execute(create('admin')),'protected');
  assert.equal(execute(create('nuevo')),'created');
  assert.equal(execute(create('nuevo'),'{"status":0,"errors":["Account already exists"]}'),'exists');
  const deletion=name=>{
    const {password,...payload}=make(name);
    return {...payload, action:'admin-delete',actor,confirmation:payload.email};
  };
  assert.equal(execute(deletion('gaa')),'protected');
  assert.equal(execute(deletion('admin')),'protected');
  assert.equal(execute({...deletion('fixture'),actor:'other@example.org'}),'denied');
  assert.equal(execute({...deletion('fixture'),confirmation:actor}),'invalid');
  const del=deletion('fixture');
  assert.equal(execute(del),'deleted');
  assert.equal(execute(del),'nonce');
  assert.equal(execute({...make(),action:'check'},'null'),'unknown');
  assert.equal(execute({...make(),action:'check'},'{"result":false}'),'unknown');
  const first=make('USER');
  assert.equal(execute(first),'changed');
  assert.equal(execute(first),'nonce');
  for(let i=0;i<3;i++) assert.equal(execute(make()),'changed');
  assert.equal(execute(make()),'throttled');
  const log = readFileSync(join(home,'webmail-nonces','audit.jsonl'),'utf8');
  assert.doesNotMatch(log,/Test&|private_token|password|signature|admin@other/);
  const last=JSON.parse(log.trim().split('\n').at(-1));
  assert.equal(last.client_ip,'192.0.2.7');
  assert.equal(last.peer_ip,'192.0.2.8');
  assert.equal(last.http,429);
});
