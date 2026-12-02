const assert = require('node:assert/strict');
const { Pool } = require('pg');
const pool = new Pool({connectionString:process.env.USER_DB_URL});
const base='http://api-gateway:3000';
const suffix=Date.now();
const emails=[`admin-${suffix}@example.com`,`user-${suffix}@example.com`];
const password='IntegrationTest123!';
const hashes=[];
async function request(path,status,{method='GET',body,token,cookie,url=base,headers={}}={}) {
 const r=await fetch(url+path,{method,headers:{'content-type':'application/json',...headers,...(token?{authorization:`Bearer ${token}`}:{ }),...(cookie?{cookie}:{})},body:body?JSON.stringify(body):undefined});
 const data=await r.json();assert.equal(r.status,status,`${method} ${path}: ${JSON.stringify(data)}`);
 console.log(`${r.status} ${method} ${path}`);
 return {data,cookie:r.headers.get('set-cookie')?.split(';')[0]};
}
async function login(email) { return request('/api/auth/login',200,{method:'POST',body:{email,password}}); }
(async()=>{try{
 for(const email of emails) await request('/api/auth/signup',201,{method:'POST',body:{name:'Integration Test',email,password,confirmPassword:password}});
 const admin=(await pool.query("UPDATE users SET role='admin' WHERE email=$1 RETURNING id",[emails[0]])).rows[0];
 const user=(await pool.query('SELECT id FROM users WHERE email=$1',[emails[1]])).rows[0];
 let a=await login(emails[0]);let u=await login(emails[1]);const at=a.data.accessToken;let ut=u.data.accessToken;
 await request('/api/admin/users',401);
 await request('/api/admin/users',403,{token:ut});
 const listed=await request('/api/admin/users?limit=2&offset=0',200,{token:at});
 for(const row of listed.data.users){assert(!('password' in row));assert(!('tokenVersion' in row));}
 await request('/api/admin/users?limit=101',400,{token:at});
 await request('/api/admin/users/invalid',400,{token:at});
 await request(`/api/admin/users/${user.id}`,200,{token:at});
 await request(`/api/admin/users/${admin.id}/status`,403,{method:'PATCH',token:at,body:{isBlocked:true}});
 await request(`/api/admin/users/${user.id}/status`,400,{method:'PATCH',token:at,body:{isBlocked:'yes'}});
 await request('/user/me',401,{url:'http://user-service:3001',headers:{'x-user-payload':JSON.stringify({userId:admin.id,role:'admin'})}});
 await request('/api/admin/users/00000000-0000-4000-8000-000000000000',404,{token:at});
 const forgedRole=require('jsonwebtoken').sign({userId:user.id,role:'admin',tokenVersion:0,jti:require('node:crypto').randomUUID()},process.env.ACCESS_SECRET,{expiresIn:'15m'});
 await request('/api/admin/users',403,{token:forgedRole});
 await request(`/api/admin/users/${user.id}/status`,200,{method:'PATCH',token:at,body:{isBlocked:true}});
 await request('/api/user/me',401,{token:ut});
 await request('/api/auth/login',403,{method:'POST',body:{email:emails[1],password}});
 await request('/api/auth/refresh',401,{method:'POST',cookie:u.cookie,body:{}});
 await request(`/api/admin/users/${user.id}/status`,200,{method:'PATCH',token:at,body:{isBlocked:false}});
 await request('/api/user/me',401,{token:ut});
 u=await login(emails[1]);ut=u.data.accessToken;
 await request('/api/user/me',200,{token:ut});
 await request(`/api/admin/users/${user.id}/revoke-tokens`,200,{method:'POST',token:at});
 await request('/api/user/me',401,{token:ut});
 await request('/api/auth/refresh',401,{method:'POST',cookie:u.cookie,body:{}});
 u=await login(emails[1]);ut=u.data.accessToken;
 await request('/api/user/logout',403,{method:'POST',token:ut,cookie:a.cookie});
 await request('/api/user/me',200,{token:ut});
 await request('/api/user/logout',200,{method:'POST',token:ut,cookie:u.cookie});
 const hash=require('node:crypto').createHash('sha256').update(ut).digest('hex');hashes.push(hash);
 assert.equal((await pool.query('SELECT count(*)::int AS n FROM token_blacklist WHERE token_hash=$1',[hash])).rows[0].n,1);
 await request('/api/user/me',401,{token:ut});
 await request('/api/auth/refresh',401,{method:'POST',cookie:u.cookie,body:{}});
 // Token uniqueness protects separately issued access tokens in the same second.
 const fresh=await login(emails[1]);await request('/api/user/me',200,{token:fresh.data.accessToken});
 assert.notEqual(fresh.data.accessToken,ut);
 await request('/api/user/logout',200,{method:'POST',token:fresh.data.accessToken,cookie:'pairscope_refresh=invalid'});
 hashes.push(require('node:crypto').createHash('sha256').update(fresh.data.accessToken).digest('hex'));
 await request('/api/user/me',401,{token:fresh.data.accessToken});
 const noCookie=await login(emails[1]);
 await request('/api/user/logout',200,{method:'POST',token:noCookie.data.accessToken});
 hashes.push(require('node:crypto').createHash('sha256').update(noCookie.data.accessToken).digest('hex'));
 await request('/api/user/me',401,{token:noCookie.data.accessToken});
 console.log('Admin and JWT revocation integration checks passed');
 }finally{
 await pool.query('DELETE FROM users WHERE email = ANY($1::text[])',[emails]);
 if(hashes.length)await pool.query('DELETE FROM token_blacklist WHERE token_hash = ANY($1::text[])',[hashes]);
 await pool.end();
 }})().catch(e=>{console.error(e);process.exitCode=1});
