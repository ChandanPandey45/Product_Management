// Runs inside blinkit.com while a sync is active: keeps a copy of the order API responses
// that the page itself requests. It changes nothing and sends nothing anywhere.
(() => {
  if (window.__tzCapture) return;
  const captured = (window.__tzCapture = []);
  const wanted = url => /\/v1\/layout\/order_(history|details)/.test(String(url));

  const originalFetch = window.fetch;
  window.fetch = function (...args) {
    const request = originalFetch.apply(this, args);
    request.then(response => {
      if (!wanted(response.url)) return;
      response.clone().text()
        .then(body => captured.push({ url: response.url, status: response.status, body }))
        .catch(() => {});
    }, () => {});
    return request;
  };

  const { open, send } = XMLHttpRequest.prototype;
  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    this.__tzUrl = String(url);
    return open.call(this, method, url, ...rest);
  };
  XMLHttpRequest.prototype.send = function (...args) {
    if (wanted(this.__tzUrl)) {
      this.addEventListener('loadend', () => {
        let body = '';
        try {
          body = this.responseType === '' || this.responseType === 'text'
            ? this.responseText : JSON.stringify(this.response);
        } catch { /* binary response */ }
        captured.push({ url: new URL(this.__tzUrl, location.href).href, status: this.status, body });
      });
    }
    return send.apply(this, args);
  };
})();
