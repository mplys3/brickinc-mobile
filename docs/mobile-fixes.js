(function () {
  "use strict";

  var COPY_WRAP_CLASS = "brick-copy-wrap";
  var COPY_BUTTON_CLASS = "brick-copy-button";

  function isVisible(element) {
    if (!element) return false;
    var rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function getActivePresetsPanel() {
    var panels = Array.prototype.slice.call(document.querySelectorAll('[role="tabpanel"]'));
    return panels.find(function (panel) {
      return isVisible(panel) && /Preset Type|Seed of Enlightenment|Export/.test(panel.textContent || "");
    });
  }

  function getExportTextarea(panel) {
    if (!panel) return null;
    var textareas = Array.prototype.slice.call(panel.querySelectorAll("textarea"));
    return textareas.find(isVisible) || null;
  }

  function setButtonState(button, text, stateClass) {
    button.textContent = text;
    button.classList.remove("is-copied", "is-error");
    if (stateClass) button.classList.add(stateClass);
    window.clearTimeout(button._brickCopyTimer);
    button._brickCopyTimer = window.setTimeout(function () {
      button.textContent = "Copy";
      button.classList.remove("is-copied", "is-error");
    }, 1600);
  }

  function legacyCopy(text) {
    var helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "readonly");
    helper.style.position = "fixed";
    helper.style.top = "0";
    helper.style.left = "-9999px";
    helper.style.width = "1px";
    helper.style.height = "1px";
    helper.style.opacity = "0";
    document.body.appendChild(helper);

    var copied = false;
    try {
      helper.focus();
      helper.select();
      helper.setSelectionRange(0, helper.value.length);
      copied = document.execCommand("copy");
    } finally {
      document.body.removeChild(helper);
    }
    return copied;
  }

  async function copyText(textarea) {
    var text = textarea.value || "";
    if (!text) return "empty";

    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return "copied";
      } catch (error) {
        return legacyCopy(text) ? "copied" : "failed";
      }
    }

    return legacyCopy(text) ? "copied" : "failed";
  }

  function installCopyButton() {
    var panel = getActivePresetsPanel();
    var textarea = getExportTextarea(panel);
    if (!textarea || textarea.closest("." + COPY_WRAP_CLASS)) return;

    var wrapper = document.createElement("div");
    wrapper.className = COPY_WRAP_CLASS;

    var button = document.createElement("button");
    button.type = "button";
    button.className = COPY_BUTTON_CLASS;
    button.textContent = "Copy";
    button.setAttribute("aria-label", "Copy exported preset");

    textarea.parentNode.insertBefore(wrapper, textarea);
    wrapper.appendChild(textarea);
    wrapper.appendChild(button);

    button.addEventListener("click", async function () {
      var currentTextarea = getExportTextarea(getActivePresetsPanel()) || textarea;
      var result = await copyText(currentTextarea);
      if (result === "copied") {
        setButtonState(button, "Copied", "is-copied");
      } else if (result === "empty") {
        setButtonState(button, "No text", "is-error");
      } else {
        setButtonState(button, "Copy failed", "is-error");
      }
    });
  }

  function keepPageAligned() {
    if (document.scrollingElement && document.scrollingElement.scrollLeft !== 0) {
      document.scrollingElement.scrollLeft = 0;
    }
    if (document.body) document.body.scrollLeft = 0;
  }

  function scheduleInstall() {
    window.requestAnimationFrame(function () {
      keepPageAligned();
      installCopyButton();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", scheduleInstall);
  } else {
    scheduleInstall();
  }

  document.addEventListener("click", function () {
    window.setTimeout(scheduleInstall, 0);
    window.setTimeout(scheduleInstall, 300);
  });

  var observer = new MutationObserver(scheduleInstall);
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();
