(function() {
  var COOKIE_NAME = 'ggf_csrf';
  var HEADER_NAME = 'X-CSRF-Token';

  function getCookie(name) {
    var match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
    return match ? decodeURIComponent(match[2]) : null;
  }

  function getToken() {
    return getCookie(COOKIE_NAME);
  }

  var origFetch = window.fetch;
  window.fetch = function(url, opts) {
    opts = opts || {};
    opts.headers = opts.headers || {};
    var token = getToken();
    if (token) {
      opts.headers[HEADER_NAME] = token;
    }
    return origFetch.call(this, url, opts);
  };

  var origSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send = function(body) {
    var token = getToken();
    if (token) {
      this.setRequestHeader(HEADER_NAME, token);
    }
    return origSend.call(this, body);
  };
})();
