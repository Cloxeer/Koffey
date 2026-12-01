/**
 * KOFFEY contact form: checks the three fields, then opens the visitor's email app with the note ready to send.
 * The address is assembled here so it is not sitting in the page source as plain text.
 */
(function () {
  var MAIL_USER = "lovato.isaiah05";
  var MAIL_HOST = "gmail.com";
  var form = document.getElementById("contact-form");
  var status = document.getElementById("form-status");
  if (!form) { return; }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = form.elements.name.value.trim();
    var email = form.elements.email.value.trim();
    var message = form.elements.message.value.trim();
    if (!name || !email || !message) { status.textContent = "Please fill in your name, email and message."; return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { status.textContent = "That email address does not look right."; return; }
    var subject = "KOFFEY: message from " + name;
    var body = message + "\n\n" + name + "\n" + email;
    status.textContent = "Opening your email app...";
    window.location.href = "mailto:" + MAIL_USER + "@" + MAIL_HOST + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  });
})();
