'use strict';
const TEST_PAGE=new URL('momo-notice-test.html',self.location.href).href;
const ICON=new URL('momo-notice-test-192.png',self.location.href).href;
const TEST_TAG='momo-notice-diagnostic-only-v1';
self.addEventListener('install',function(e){e.waitUntil(self.skipWaiting());});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim());});
// Compatible older Chromium install criteria, without caching or controlling the game's files.
self.addEventListener('fetch',function(e){
 if(e.request.method!=='GET'||e.request.mode!=='navigate'||new URL(e.request.url).pathname!==new URL(TEST_PAGE).pathname)return;
 e.respondWith(fetch(e.request).catch(function(){return new Response('<!doctype html><meta charset="utf-8"><title>毛毛通知测试</title><p>当前没有网络，请连接网络后重新打开通知测试。</p>',{headers:{'Content-Type':'text/html; charset=utf-8'}});}));
});
async function testNotification(){
 const old=await self.registration.getNotifications({tag:TEST_TAG});
 old.forEach(function(n){n.close();});
 await self.registration.showNotification('毛毛·通知测试 💌',{
  body:'这是一封测试信，不是柚柚的真实邮件。',
  icon:ICON,badge:ICON,tag:TEST_TAG,silent:true,renotify:false,
  data:{source:'momo-notice-test',url:TEST_PAGE}
 });
 const active=await self.registration.getNotifications({tag:TEST_TAG});
 return active.length;
}
self.addEventListener('message',function(e){
 // Accept commands only from the dedicated diagnostic page at the exact URL.
 if(!e.source||!e.source.url||new URL(e.source.url).pathname!==new URL(TEST_PAGE).pathname||new URL(e.source.url).origin!==new URL(TEST_PAGE).origin)return;
 const data=e.data||{},port=e.ports&&e.ports[0];if(!port)return;
 if(data.type!=='test-notification'&&data.type!=='clear-test-notification')return;
 e.waitUntil((async function(){
  try{
   if(data.type==='clear-test-notification'){
    const list=await self.registration.getNotifications({tag:TEST_TAG});
    list.forEach(function(n){n.close()});port.postMessage({ok:true,count:0});return;
   }
   if(data.delay===10000)await new Promise(function(resolve){setTimeout(resolve,10000)});
   const count=await testNotification();port.postMessage({ok:true,count:count});
  }catch(e){port.postMessage({ok:false,message:(e.name||'Error')+': '+(e.message||String(e))});}
 })());
});
self.addEventListener('notificationclick',function(e){
 if(e.notification.tag!==TEST_TAG)return;
 e.notification.close();
 e.waitUntil((async function(){
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:false});
  for(const client of windows)if(new URL(client.url).pathname===new URL(TEST_PAGE).pathname)return client.focus();
  return self.clients.openWindow(TEST_PAGE);
 })());
});
