// Empty push payloads keep inquiry identifiers and message text off the lock screen.
self.addEventListener('push',event=>{
  event.waitUntil(self.registration.showNotification('Nickwrite',{
    body:'Check your admin inbox for updates.',
    tag:'nickwrite-inbox',
    renotify:true
  }));
});

self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil(self.clients.openWindow('/admin'));
});
