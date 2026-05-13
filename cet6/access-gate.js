(function () {
  const SESSION_KEY = "cet6-access-granted-v1";
  const blankUrl = "about:blank";

  function allowedNames() {
    return Array.isArray(window.CET6_ALLOWED_NAMES) ? window.CET6_ALLOWED_NAMES : [];
  }

  function unlock() {
    document.body.classList.remove("access-locked");
    document.body.classList.add("access-unlocked");
    const shell = document.getElementById("appShell");
    if (shell) shell.setAttribute("aria-hidden", "false");
  }

  function exitPage() {
    document.body.classList.add("access-locked");
    try {
      window.location.replace(blankUrl);
    } catch {
      window.location.href = blankUrl;
    }
  }

  function isAllowed(answer) {
    const normalized = answer.trim();
    return allowedNames().some((name) => normalized === String(name).trim());
  }

  function bindGate() {
    if (sessionStorage.getItem(SESSION_KEY) === "yes") {
      unlock();
      return;
    }

    const form = document.getElementById("accessGateForm");
    const input = document.getElementById("accessGateInput");
    if (!form || !input) {
      exitPage();
      return;
    }

    input.focus();
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (isAllowed(input.value)) {
        sessionStorage.setItem(SESSION_KEY, "yes");
        unlock();
        return;
      }
      exitPage();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindGate);
  } else {
    bindGate();
  }
})();
